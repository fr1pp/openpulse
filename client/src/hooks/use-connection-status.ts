import { useState, useEffect } from 'react'
import { useQueryClient } from '@tanstack/react-query'
import { socket } from '@/lib/socket'

export type ConnectionState = 'connected' | 'reconnecting' | 'disconnected'

export interface ConnectionStatus {
  status: ConnectionState
  reconnectAttempt: number
  lastDataAt: Date | null
}

/**
 * Tracks Socket.io connection state for UI display.
 * On reconnect, invalidates vitals queries to trigger backfill.
 */
export function useConnectionStatus(): ConnectionStatus {
  const queryClient = useQueryClient()
  const [status, setStatus] = useState<ConnectionState>(
    socket.connected ? 'connected' : 'disconnected',
  )
  const [reconnectAttempt, setReconnectAttempt] = useState(0)
  const [lastDataAt, setLastDataAt] = useState<Date | null>(null)

  useEffect(() => {
    function onConnect() {
      setStatus('connected')
      setReconnectAttempt(0)
    }

    function onDisconnect() {
      setStatus('disconnected')
    }

    function onReconnectAttempt(attempt: number) {
      setStatus('reconnecting')
      setReconnectAttempt(attempt)
    }

    function onReconnect() {
      setStatus('connected')
      setReconnectAttempt(0)
      // Invalidate only active latest + recent queries to trigger backfill.
      // History queries have 5min staleTime and will naturally refetch when accessed.
      // Using refetchType: 'active' ensures only queries with mounted observers refetch,
      // preventing a thundering herd of requests for patients the user isn't viewing.
      queryClient.invalidateQueries({
        queryKey: ['vitals', 'latest'],
        refetchType: 'active',
      })
      queryClient.invalidateQueries({
        queryKey: ['vitals', 'recent'],
        refetchType: 'active',
      })
    }

    function onData() {
      setLastDataAt(new Date())
    }

    socket.on('connect', onConnect)
    socket.on('disconnect', onDisconnect)
    socket.on('vitals:update', onData)
    socket.on('vitals:batch', onData)
    socket.io.on('reconnect_attempt', onReconnectAttempt)
    socket.io.on('reconnect', onReconnect)

    return () => {
      socket.off('connect', onConnect)
      socket.off('disconnect', onDisconnect)
      socket.off('vitals:update', onData)
      socket.off('vitals:batch', onData)
      socket.io.off('reconnect_attempt', onReconnectAttempt)
      socket.io.off('reconnect', onReconnect)
    }
  }, [queryClient])

  return { status, reconnectAttempt, lastDataAt }
}
