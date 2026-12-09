import { nativeOfflineEnabled } from '../shared/platform/capabilities'
import { closeFriendsRealtimeForToken } from '../shared/realtime/friendsRealtime'
import { clearUserCache } from '../offline/database'
import {
  invalidateUserCacheGeneration,
  serializeCache,
  setCacheSessionGuard
} from '../offline/syncChanges'
import {
  AppState, View, Text, Button
} from 'react-native'
import {
  loadServerConfiguration
} from '../shared/api/serverConfiguration'
import NetInfo from '@react-native-community/netinfo'
import { createAutoSync } from '../offline/autoSync'
import { synchronizePendingOperations } from '../offline/syncService'
import {
  createContext,
  useContext,
  useEffect,
  useState,
  useRef,
  type ReactNode
} from 'react'
import * as SecureStore from '../shared/storage/secureStorage'
import { closeRealtimeForToken } from '../shared/realtime/eventRealtime'
import {
  api,
  setUnauthorizedHandler,
  setApiOffline,
  apiOrigin,
  serverStorageSuffix,
  type User
} from '../shared/api/api'
import {
  SessionManager,
  type SessionState
} from './SessionManager'

import {
  parseSessionRecord,
  encodeSessionRecord,
  offlineIdentity
} from './sessionRecord'

const STORAGE_KEY = 'musicroom.session.v1'

function storageKey(): string {
  return STORAGE_KEY + serverStorageSuffix()
}

interface SessionContextValue {
  session: SessionState
  connection: 'unknown' | 'online' | 'offline'
  restore: () => Promise<void>
  refreshUser: (expectedToken: string) => Promise<void>
  login: (email: string, password: string) => Promise<void>
  loginGoogle: (credential: string) => Promise<void>
  logout: () => Promise<void>
}

const SessionContext = createContext<SessionContextValue | null>(
  null
)

// Le cache peut etre efface sans supprimer les modifications
// locales non synchronisees.

async function purgeSessionCache(userId: string) {
  if (!nativeOfflineEnabled) return
  invalidateUserCacheGeneration(userId)

  try {
    await serializeCache(() => clearUserCache(userId))
  } catch {
    console.warn('Nettoyage du cache local incomplet.')
  }
}

async function storedUserId(): Promise<string | null> {
  const raw = await SecureStore.getItemAsync(storageKey())

  return parseSessionRecord(raw)?.userId ?? null
}

const manager = new SessionManager(
  {
    get: async () => {
      const raw = await SecureStore.getItemAsync(storageKey())
      return parseSessionRecord(raw)?.token ?? null
    },
    set: async (token, userId) => {
      const previousUser = await storedUserId()

      await SecureStore.setItemAsync(
        storageKey(),
        encodeSessionRecord(token, userId)
      )

      if (previousUser && previousUser !== userId) {
        await purgeSessionCache(previousUser)
      }
    },
    getOfflineUserId: async token => offlineIdentity(
      await SecureStore.getItemAsync(storageKey()),
      token
    ),
    remove: async () => {
      const userId = await storedUserId().catch(() => null)

      await SecureStore.deleteItemAsync(storageKey())

      if (userId) {
        await purgeSessionCache(userId)
      }
    }
  },
  {
    me: async (token) => {
      const result = await api<{ user: User }>(
        '/auth/me',
        { token }
      )
      return result.user
    },
    login: (email, password) => api<{
      token: string
      user: User
    }>('/auth/login', {
      method: 'POST',
      body: { email, password }
    }),
    googleLogin: (credential) => api<{
      token: string
      user: User
    }>('/auth/google/login', {
      method: 'POST',
      body: { credential }
    })
  },
  nativeOfflineEnabled
)

setCacheSessionGuard(userId => {
  const state = manager.current

  return state.status === 'authenticated' &&
    state.user.id === userId
})

// Eviter deux restaurations simultanees declenchees par
// NetInfo, le retour au premier plan ou un bouton.

function restoreSession(): Promise<void> {
  if (manager.current.status === 'loading') {
    return Promise.resolve()
  }

  return manager.restore()
}

export function SessionProvider({
  children
}: {
  children: ReactNode
}) {
  const [ready, setReady] = useState(false)
  const [failure, setFailure] = useState(false)
  const [attempt, setAttempt] = useState(0)

  useEffect(() => {
    let active = true

    void loadServerConfiguration()
      .then(() => {
        if (active) setReady(true)
      })
      .catch(() => {
        if (active) setFailure(true)
      })

    return () => { active = false }
  }, [attempt])

  if (!ready) {
    return (
      <View style={{
        flex: 1,
        justifyContent: 'center',
        padding: 24
      }}>
        <Text>
          {failure
            ? 'Configuration locale indisponible.'
            : 'Initialisation…'}
        </Text>

        {failure ? (
          <Button
            title="Réessayer"
            onPress={() => {
              setFailure(false)
              setAttempt(n => n + 1)
            }}
          />
        ) : null}
      </View>
    )
  }

  return (
    <ConfiguredSessionProvider>
      {children}
    </ConfiguredSessionProvider>
  )
}

function ConfiguredSessionProvider({
  children
}: {
  children: ReactNode
}) {
  const [session, setSession] = useState<SessionState>(
    manager.current
  )

  const [connection, setConnection] = useState<
    'unknown' | 'online' | 'offline'
  >('unknown')

  const reconnectProbe = useRef<
    () => Promise<void>
  >(async () => {})

  useEffect(() => {
    let activeToken: string | null = null
    let activeUserId: string | null = null
    let online = false
    let knownOffline = false
    let linkDown = false
    let stopped = false
    let needsOnlineWork = true
    let probe: AbortController | null = null
    let foreground = AppState.currentState === 'active'

    const automaticSync = createAutoSync(
      () => {
        const state = manager.current

        return online &&
          foreground &&
          state.status === 'authenticated'
            ? state
            : null
      },

      (state, current) =>
        synchronizePendingOperations(
          state.user.id,
          state.token,
          current
        )
    )

    function requestSync() {
      if (!nativeOfflineEnabled) return
      void automaticSync.request().catch(() => {
        console.warn('Synchronisation locale indisponible.')
      })
    }

    function requestOnlineWork() {
      if (!online || !foreground) return

      const state = manager.current

      if (
        state.status === 'error' &&
        (
          state.offlineUserId ||
          state.message === 'Connexion au serveur impossible' ||
          state.message === 'Le serveur ne répond pas'
        )
      ) {
        void restoreSession().catch(() => {
          console.warn('Restauration de session impossible.')
        })

        return
      }

      requestSync()
    }

    function updateConnection(nextOnline: boolean) {
      if (stopped) return

      const recovered = !online && nextOnline

      online = nextOnline
      knownOffline = !nextOnline

      setApiOffline(knownOffline)
      setConnection(nextOnline ? 'online' : 'offline')

      if (!nextOnline) {
        manager.enterOffline()
        return
      }

      const state = manager.current

      const needsRestore =
        state.status === 'error' &&
        (
          Boolean(state.offlineUserId) ||
          state.message === 'Connexion au serveur impossible' ||
          state.message === 'Le serveur ne répond pas'
        )

      if (recovered || needsOnlineWork || needsRestore) {
        needsOnlineWork = false
        requestOnlineWork()
      }
    }

    function cancelProbe() {
      const current = probe
      probe = null
      current?.abort()
    }

    async function checkBackend(): Promise<void> {
      if (
        stopped || !foreground || linkDown || probe
      ) return

      let origin: string

      try {
        origin = apiOrigin()
      } catch {
        // Une adresse API invalide n'est pas
        // une panne de connexion.
        return
      }

      const controller = new AbortController()
      probe = controller

      const timeout = setTimeout(
        () => controller.abort(), 2500
      )

      try {
        const response = await fetch(
          `${origin}/api/health`,
          { signal: controller.signal }
        )

        const healthy = response.ok &&
          (await response.json()).status === 'ok'

        if (probe === controller) {
          updateConnection(healthy)
        }
      } catch {
        if (probe === controller) {
          updateConnection(false)
        }
      } finally {
        clearTimeout(timeout)

        if (probe === controller) {
          probe = null
        }
      }
    }

    reconnectProbe.current = checkBackend

    const stopNetwork = NetInfo.addEventListener(state => {
      linkDown = state.isConnected === false

      if (linkDown) {
        cancelProbe()
        updateConnection(false)
      } else {
        void checkBackend()
      }
    })

    // Verifier aussi les pannes du serveur ou de la BDD,
    // meme lorsque le telephone reste connecte au Wifi.
    const healthTimer = setInterval(
      () => { void checkBackend() }, 4000
    )

    const appSubscription = AppState.addEventListener(
      'change',
      state => {
        const next = state === 'active'
        const resumed = !foreground && next

        foreground = next

        if (!foreground) cancelProbe()

        if (resumed) {
          needsOnlineWork = true
          void checkBackend()
        }
      }
    )

    const unsubscribe = manager.subscribe(next => {
      // La connexion a pu etre perdue pendant
      // une restauration ou une authentification.
      if (
        knownOffline &&
        next.status === 'authenticated'
      ) {
        manager.enterOffline()
        return
      }

      const nextToken = next.status === 'authenticated'
        ? next.token
        : null

      if (activeToken && activeToken !== nextToken) {
        // Fermer les connexions privées avant la mise
        // à jour de la navigation.
        closeRealtimeForToken(activeToken)
        closeFriendsRealtimeForToken(activeToken)
      }

      const nextUserId = next.status === 'authenticated'
        ? next.user.id
        : null

      if (
        activeUserId &&
        (
          activeUserId !== nextUserId ||
          activeToken !== nextToken
        )
      ) {
        invalidateUserCacheGeneration(activeUserId)

        if (nextUserId && activeUserId !== nextUserId) {
          void purgeSessionCache(activeUserId)
        }
      }

      activeUserId = nextUserId
      activeToken = nextToken
      setSession(next)

      if (next.status === 'authenticated') {
        requestSync()
      }
    })

    const removeUnauthorizedHandler = setUnauthorizedHandler(
      (token) => manager.unauthorized(token)
    )

    void manager.restore()
    void checkBackend()

    return () => {
      stopped = true
      clearInterval(healthTimer)
      cancelProbe()
      reconnectProbe.current = async () => {}
      setApiOffline(false)
      automaticSync.stop()
      stopNetwork()
      appSubscription.remove()
      unsubscribe()
      removeUnauthorizedHandler()
    }
  }, [])

  return (
    <SessionContext.Provider value={{
      session,
      connection,
      restore: () => connection === 'offline'
        ? reconnectProbe.current()
        : restoreSession(),
      refreshUser: token => manager.refreshUser(token),
      login: (email, password) => manager.login(email, password),
      loginGoogle: (credential) => manager.loginGoogle(credential),
      logout: () => manager.logout()
    }}>
      {children}
    </SessionContext.Provider>
  )
}

export function useSession(): SessionContextValue {
  const value = useContext(SessionContext)

  if (!value) {
    throw new Error('SessionProvider manquant')
  }

  return value
}

export function isCurrentSession(
  state: SessionState
): boolean {
  return manager.current === state
}


// Verification directe de la session courante.
export function isCurrentSessionToken(token: string): boolean {
  const state = manager.current

  return (
    state.status === 'authenticated' &&
    state.token === token
  )
}
