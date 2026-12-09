import {
  apiServerOrigin
} from '../serverConfiguration'
import { io } from 'socket.io-client'

import { createFriendsRealtimeManager } from '@music-room/shared'

export type { AccountEvent } from '@music-room/shared'

const manager = createFriendsRealtimeManager(token => {
const options = {
      path: '/socket.io',
      auth: { token },
      autoConnect: false,
      reconnection: true
    }
    const origin = apiServerOrigin()
    const socket = origin
      ? io(origin, options)
      : io(options)

  return socket
})

export const subscribeAccountRealtime = manager.subscribeAccount
export const subscribeFriendsRealtime = manager.subscribe
