import { useSyncExternalStore } from 'react'
import { getSocket } from './socket'

export type SocketStatus = 'connected' | 'disconnected'

function subscribe(onChange: () => void) {
  const socket = getSocket()
  socket.on('connect', onChange)
  socket.on('disconnect', onChange)
  return () => {
    socket.off('connect', onChange)
    socket.off('disconnect', onChange)
  }
}

function getStatus(): SocketStatus {
  return getSocket().connected ? 'connected' : 'disconnected'
}

export function useSocketStatus(): SocketStatus {
  return useSyncExternalStore(subscribe, getStatus)
}
