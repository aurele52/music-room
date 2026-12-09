import { io } from 'socket.io-client'
import { apiOrigin } from '../api/api'
import { createEventRealtimeManager } from '@music-room/shared'

export { createEventRealtimeManager } from '@music-room/shared'

export type {
  RealtimeChannel,
  RealtimeSubscription
} from '@music-room/shared'

const realtimeManager = createEventRealtimeManager(
  token => io(apiOrigin(), {
    path: '/socket.io',
    auth: { token },
    autoConnect: false,
    reconnection: true
  })
)

export const subscribeEventRealtime =
  realtimeManager.subscribe

export const closeRealtimeForToken =
  realtimeManager.closeToken
