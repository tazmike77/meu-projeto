import { useState, useEffect, useRef, useCallback } from 'react'

export const useWebSocket = (url, options = {}) => {
  const {
    reconnectInterval = 3000,
    reconnectAttempts = 10,
    onOpen,
    onMessage,
    onError,
    onClose
  } = options

  const [data, setData] = useState(null)
  const [isConnected, setIsConnected] = useState(false)
  const [error, setError] = useState(null)

  const wsRef = useRef(null)
  const reconnectTimeoutRef = useRef(null)
  const reconnectCountRef = useRef(0)
  const mountedRef = useRef(true)

  const connect = useCallback(() => {
    if (!mountedRef.current) return

    try {
      // Close existing connection if any
      if (wsRef.current) {
        wsRef.current.close()
      }

      const ws = new WebSocket(url)
      wsRef.current = ws

      ws.onopen = (event) => {
        if (!mountedRef.current) return

        console.log('WebSocket connected')
        setIsConnected(true)
        setError(null)
        reconnectCountRef.current = 0

        if (onOpen) onOpen(event)
      }

      ws.onmessage = (event) => {
        if (!mountedRef.current) return

        try {
          const parsedData = JSON.parse(event.data)
          setData(parsedData)

          if (onMessage) onMessage(parsedData)
        } catch (err) {
          console.error('Error parsing WebSocket message:', err)
          setError('Error parsing message')
        }
      }

      ws.onerror = (event) => {
        if (!mountedRef.current) return

        console.error('WebSocket error:', event)
        setError('Connection error')

        if (onError) onError(event)
      }

      ws.onclose = (event) => {
        if (!mountedRef.current) return

        console.log('WebSocket closed')
        setIsConnected(false)

        if (onClose) onClose(event)

        // Attempt to reconnect
        if (reconnectCountRef.current < reconnectAttempts) {
          reconnectCountRef.current++
          console.log(
            `Reconnecting... Attempt ${reconnectCountRef.current}/${reconnectAttempts}`
          )

          reconnectTimeoutRef.current = setTimeout(() => {
            connect()
          }, reconnectInterval)
        } else {
          setError('Max reconnection attempts reached')
        }
      }
    } catch (err) {
      console.error('Error creating WebSocket:', err)
      setError('Failed to create connection')
    }
  }, [url, reconnectInterval, reconnectAttempts, onOpen, onMessage, onError, onClose])

  const disconnect = useCallback(() => {
    if (reconnectTimeoutRef.current) {
      clearTimeout(reconnectTimeoutRef.current)
    }

    if (wsRef.current) {
      wsRef.current.close()
      wsRef.current = null
    }

    setIsConnected(false)
  }, [])

  const sendMessage = useCallback((message) => {
    if (wsRef.current && wsRef.current.readyState === WebSocket.OPEN) {
      wsRef.current.send(JSON.stringify(message))
      return true
    }
    console.warn('WebSocket is not connected')
    return false
  }, [])

  const reconnect = useCallback(() => {
    reconnectCountRef.current = 0
    disconnect()
    connect()
  }, [connect, disconnect])

  useEffect(() => {
    mountedRef.current = true
    connect()

    return () => {
      mountedRef.current = false
      disconnect()
    }
  }, [connect, disconnect])

  return {
    data,
    isConnected,
    error,
    sendMessage,
    reconnect,
    disconnect
  }
}
