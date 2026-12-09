import { io } from 'socket.io-client'
import { apiOrigin } from '../api/api'
import { createFriendsRealtimeManager } from '@music-room/shared'

export { createFriendsRealtimeManager } from '@music-room/shared'

export type {
  AccountEvent,
  FriendsSocket,
  FriendsSocketFactory
} from '@music-room/shared'

const manager = createFriendsRealtimeManager(
  token => io(apiOrigin(), {
    path: '/socket.io',
    auth: { token },
    autoConnect: false,
    reconnection: true
  })
)

export const subscribeFriendsRealtime =
  manager.subscribe

export const subscribeAccountRealtime =
  manager.subscribeAccount

export const closeFriendsRealtimeForToken =
  manager.closeToken
