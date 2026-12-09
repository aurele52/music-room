export type RealtimeChannel =
  | 'tracks'
  | 'playlists'
  | 'session'

export interface RealtimeSubscription {
  onChanged: () => void
  onAccessChanged: () => void
}

interface RealtimeSocket {
  connected: boolean
  on(event: string, listener: (...args: any[]) => void): unknown
  emit(event: string, ...args: any[]): unknown
  connect(): unknown
  disconnect(): unknown
}

export function createEventRealtimeManager(
  factory: (token: string) => RealtimeSocket,
  validateEventId?: boolean
): {
  subscribe(
    token: string,
    eventId: string,
    channel: RealtimeChannel,
    subscription: RealtimeSubscription
  ): () => void

  closeToken(token: string): void
}

export type AccountEvent =
  | 'friends:changed'
  | 'events:changed'
  | 'events:discovery-changed'
  | 'event:participants-changed'

type Listener = (payload?: unknown) => void

export interface FriendsSocket {
  connected: boolean
  on(event: string, listener: Listener): unknown
  connect(): unknown
  disconnect(): unknown
}

export type FriendsSocketFactory =
  (token: string) => FriendsSocket

export function createFriendsRealtimeManager(
  factory: FriendsSocketFactory
): {
  subscribe(
    token: string,
    listener: () => void
  ): () => void

  subscribeAccount(
    token: string,
    event: AccountEvent,
    listener: Listener
  ): () => void

  closeToken(token: string): void
}
