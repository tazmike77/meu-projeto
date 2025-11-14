const resolveBaseUrl = (env = import.meta.env) => {
  const candidate = (env?.VITE_API_BASE_URL || '/api').trim()
  if (candidate.endsWith('/')) {
    return candidate.slice(0, -1)
  }
  return candidate
}

const API_BASE_URL = resolveBaseUrl()

// Sanitize input to prevent XSS
const sanitizeInput = (input) => {
  if (typeof input === 'string') {
    return input.replace(/[<>\"']/g, '')
  }
  return input
}

// Generic fetch with error handling and timeout
const fetchWithTimeout = async (url, options = {}, timeout = 10000) => {
  const controller = new AbortController()
  const timeoutId = setTimeout(() => controller.abort(), timeout)

  try {
    const response = await fetch(url, {
      ...options,
      signal: controller.signal,
      headers: {
        'Content-Type': 'application/json',
        ...options.headers
      }
    })

    clearTimeout(timeoutId)

    if (!response.ok) {
      const errorData = await response.json().catch(() => ({}))
      throw new Error(errorData.message || `HTTP error! status: ${response.status}`)
    }

    return await response.json()
  } catch (error) {
    clearTimeout(timeoutId)

    if (error.name === 'AbortError') {
      throw new Error('Request timeout')
    }

    throw error
  }
}

// Get all devices status
export const getDevicesStatus = async () => {
  try {
    return await fetchWithTimeout(`${API_BASE_URL}/devices`)
  } catch (error) {
    console.error('Error fetching devices status:', error)
    throw error
  }
}

// Get power consumption data
export const getPowerData = async () => {
  try {
    return await fetchWithTimeout(`${API_BASE_URL}/power`)
  } catch (error) {
    console.error('Error fetching power data:', error)
    throw error
  }
}

// Get temperature data
export const getTemperatureData = async () => {
  try {
    return await fetchWithTimeout(`${API_BASE_URL}/temperature`)
  } catch (error) {
    console.error('Error fetching temperature data:', error)
    throw error
  }
}

// Get relay status
export const getRelayStatus = async (relayId) => {
  try {
    const sanitizedId = sanitizeInput(relayId)
    return await fetchWithTimeout(`${API_BASE_URL}/relay/${sanitizedId}`)
  } catch (error) {
    console.error(`Error fetching relay ${relayId} status:`, error)
    throw error
  }
}

// Toggle relay state (legacy endpoint)
export const toggleRelay = async (relayId, state) => {
  try {
    const sanitizedId = sanitizeInput(relayId)
    const sanitizedState = Boolean(state)

    return await fetchWithTimeout(
      `${API_BASE_URL}/relay/${sanitizedId}`,
      {
        method: 'POST',
        body: JSON.stringify({ state: sanitizedState })
      }
    )
  } catch (error) {
    console.error(`Error toggling relay ${relayId}:`, error)
    throw error
  }
}

// Toggle device relay by deviceId
export const toggleDeviceRelay = async (deviceId, turn) => {
  try {
    const sanitizedId = sanitizeInput(deviceId)

    // Valida que turn é 'on' ou 'off'
    if (turn !== 'on' && turn !== 'off') {
      throw new Error('Invalid turn parameter. Must be "on" or "off"')
    }

    return await fetchWithTimeout(
      `${API_BASE_URL}/devices/${sanitizedId}/relay`,
      {
        method: 'POST',
        body: JSON.stringify({ turn })
      }
    )
  } catch (error) {
    console.error(`Error toggling device ${deviceId} relay:`, error)
    throw error
  }
}

// Get historical data
export const getHistoricalData = async (type, period = '24h') => {
  try {
    const sanitizedType = sanitizeInput(type)
    const sanitizedPeriod = sanitizeInput(period)
    return await fetchWithTimeout(
      `${API_BASE_URL}/history/${sanitizedType}?period=${sanitizedPeriod}`
    )
  } catch (error) {
    console.error(`Error fetching historical data for ${type}:`, error)
    throw error
  }
}

export const getDeviceOverview = async (deviceId) => {
  try {
    const sanitizedId = sanitizeInput(deviceId)
    return await fetchWithTimeout(`${API_BASE_URL}/devices/${sanitizedId}/overview`)
  } catch (error) {
    console.error(`Error fetching overview for ${deviceId}:`, error)
    throw error
  }
}

export const getPowerOverview = async () => {
  try {
    return await fetchWithTimeout(`${API_BASE_URL}/power`)
  } catch (error) {
    console.error('Error fetching power overview:', error)
    throw error
  }
}

export const getTemperatureOverview = async () => {
  try {
    return await fetchWithTimeout(`${API_BASE_URL}/temperature`)
  } catch (error) {
    console.error('Error fetching temperature overview:', error)
    throw error
  }
}

// Health check
export const healthCheck = async () => {
  try {
    return await fetchWithTimeout(`${API_BASE_URL}/health`, {}, 5000)
  } catch (error) {
    console.error('Health check failed:', error)
    throw error
  }
}

export default {
  getDevicesStatus,
  getPowerData,
  getTemperatureData,
  getRelayStatus,
  toggleRelay,
  toggleDeviceRelay,
  getHistoricalData,
  getDeviceOverview,
  getPowerOverview,
  getTemperatureOverview,
  healthCheck
}

export const __test__ = {
  sanitizeInput,
  resolveBaseUrl
}
