import {
  apiServerOrigin
} from '../serverConfiguration'
import { io } from 'socket.io-client'

import { createEventRealtimeManager } from '@music-room/shared'

const manager = createEventRealtimeManager(token => {
const options = {
    path: '/socket.io',
    auth: { token },
    autoConnect: false
  }
  const origin = apiServerOrigin()
  const socket = origin
    ? io(origin, options)
    : io(options)

  return socket
}, false)

export const subscribeEventRealtime = manager.subscribe
