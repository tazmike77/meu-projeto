import { useState, useEffect, useMemo, useCallback } from 'react'
import {
  Moon,
  Sun,
  Wifi,
  WifiOff,
  RefreshCw,
  Activity,
  Zap,
  Gauge,
  Thermometer
} from 'lucide-react'
import { useWebSocket } from './hooks/useWebSocket'
import { useTheme } from './hooks/useTheme'
import { getDeviceOverview, toggleDeviceRelay } from './services/api'
import './App.css'

const TARGET_DEVICE_ID = import.meta.env?.VITE_TARGET_DEVICE_ID || 'shellyplus1pm-10061ccca184'
const TARGET_SENSORS = (import.meta.env?.VITE_TARGET_TEMPERATURE_SENSORS || '0,1,2,3')
  .split(',')
  .map((value) => parseInt(value, 10))
  .filter((value) => !isNaN(value))

const resolveWebSocketUrl = () => {
  if (import.meta.env?.VITE_WS_URL) {
    return import.meta.env.VITE_WS_URL
  }
  const protocol = window.location.protocol === 'https:' ? 'wss:' : 'ws:'
  const host = window.location.host
  return `${protocol}//${host}/ws`
}

const createEmptyDevice = () => ({
  id: TARGET_DEVICE_ID,
  name: TARGET_DEVICE_ID,
  power: null,
  voltage: null,
  current: null,
  totalEnergy: null,
  temperatures: [],
  updatedAt: null,
  status: null,
  relayState: null
})

const formatNumber = (value, fallback = '--', digits = 1) => {
  if (value === null || value === undefined || Number.isNaN(value)) {
    return fallback
  }
  return Number(value).toFixed(digits)
}

const buildSensorLabel = (id) => `Sensor ${id + 1}`

function App() {
  const { theme, toggleTheme } = useTheme()
  const wsUrl = resolveWebSocketUrl()
  const { data: wsData, isConnected, reconnect, error: wsError } = useWebSocket(wsUrl)

  const [device, setDevice] = useState(createEmptyDevice())
  const [lastUpdate, setLastUpdate] = useState(null)
  const [isLoading, setIsLoading] = useState(true)
  const [bootError, setBootError] = useState(null)
  const [isTogglingRelay, setIsTogglingRelay] = useState(false)
  const [relayError, setRelayError] = useState(null)

  const loadInitialSnapshot = useCallback(async () => {
    try {
      setIsLoading(true)
      const snapshot = await getDeviceOverview(TARGET_DEVICE_ID)
      if (snapshot?.device) {
        setDevice((prev) => ({
          ...prev,
          name: snapshot.device.name || prev.name,
          power: snapshot.power?.power ?? prev.power,
          voltage: snapshot.power?.voltage ?? prev.voltage,
          current: snapshot.power?.current ?? prev.current,
          totalEnergy: snapshot.power?.total ?? prev.totalEnergy,
          status: snapshot.status || prev.status,
          relayState: deriveRelayState(snapshot.status, prev.relayState),
          temperatures: normalizeTemperaturePayload(snapshot.temperature),
          updatedAt: new Date()
        }))
        setLastUpdate(new Date())
      }
      setBootError(null)
    } catch (error) {
      console.error('Falha ao carregar overview inicial', error)
      setBootError('Não foi possível obter os dados iniciais do dispositivo.')
    } finally {
      setIsLoading(false)
    }
  }, [])

  useEffect(() => {
    loadInitialSnapshot()
    const interval = setInterval(loadInitialSnapshot, 60 * 1000)
    return () => clearInterval(interval)
  }, [loadInitialSnapshot])

  useEffect(() => {
    if (!wsData || !wsData.event || !wsData.data) {
      return
    }

    if (wsData.data.deviceId !== TARGET_DEVICE_ID) {
      return
    }

    setLastUpdate(new Date())
    setDevice((prev) => updateDeviceFromEvent(prev, wsData))
  }, [wsData])

  const formatLastUpdate = () => {
    if (!lastUpdate) return 'Nunca'
    const now = new Date()
    const diff = Math.floor((now - lastUpdate) / 1000)

    if (diff < 60) return `${diff}s atrás`
    if (diff < 3600) return `${Math.floor(diff / 60)}m atrás`
    return lastUpdate.toLocaleTimeString('pt-PT')
  }

  const metrics = useMemo(() => ([
    {
      label: 'Consumo atual',
      value: formatNumber(device.power, '--', 0),
      unit: 'W',
      icon: <Zap size={18} />,
      accent: 'metric-accent-power'
    },
    {
      label: 'Tensão',
      value: formatNumber(device.voltage, '--', 1),
      unit: 'V',
      icon: <Gauge size={18} />,
      accent: 'metric-accent-voltage'
    },
    {
      label: 'Corrente',
      value: formatNumber(device.current, '--', 2),
      unit: 'A',
      icon: <Activity size={18} />,
      accent: 'metric-accent-current'
    },
    {
      label: 'Consumo total',
      value: formatNumber(convertWhToKwh(device.totalEnergy), '--', 2),
      unit: 'kWh',
      icon: <Zap size={18} />,
      accent: 'metric-accent-total'
    }
  ]), [device.power, device.voltage, device.current, device.totalEnergy])

  const handleRelayToggle = async () => {
    try {
      setIsTogglingRelay(true)
      setRelayError(null)
      const nextState = !(device.relayState === true)
      await toggleDeviceRelay(TARGET_DEVICE_ID, nextState ? 'on' : 'off')
      setDevice(prev => ({
        ...prev,
        relayState: nextState
      }))
    } catch (error) {
      console.error('Erro ao alternar relé', error)
      setRelayError(error.message || 'Não foi possível alternar o relé.')
    } finally {
      setIsTogglingRelay(false)
    }
  }

  return (
    <div className="app" data-theme={theme}>
      <header className="header">
        <div className="header-content">
          <div className="header-left">
            <h1 className="header-title">Shelly Plus 1PM • Painel dedicado</h1>
            <div className="header-status">
              {isConnected ? (
                <>
                  <Wifi size={16} className="status-icon connected" />
                  <span className="status-text">Conectado</span>
                </>
              ) : (
                <>
                  <WifiOff size={16} className="status-icon disconnected" />
                  <span className="status-text">Desconectado</span>
                </>
              )}
              <span className="status-divider">•</span>
              <span className="status-update">
                Última atualização: {formatLastUpdate()}
              </span>
            </div>
          </div>

          <div className="header-actions">
            <button
              className="btn btn-icon"
              onClick={reconnect}
              disabled={isConnected}
              aria-label="Reconectar"
              title="Reconectar"
            >
              <RefreshCw size={16} />
            </button>
            <button
              className="btn btn-icon"
              onClick={toggleTheme}
              aria-label="Alternar tema"
              title="Alternar tema"
            >
              {theme === 'dark' ? <Sun size={16} /> : <Moon size={16} />}
            </button>
          </div>
        </div>
      </header>

      <main className="main-content">
        {!isConnected && (
          <div className="alert alert-warning">
            <Activity size={20} />
            <div>
              <strong>Conexão interrompida</strong>
              <p>Estamos a tentar restabelecer a ligação aos dispositivos Shelly.</p>
            </div>
          </div>
        )}

        {bootError && (
          <div className="alert alert-error">
            <Activity size={20} />
            <div>
              <strong>Falha ao carregar dados iniciais</strong>
              <p>{bootError}</p>
            </div>
          </div>
        )}

        {wsError && (
          <div className="alert alert-info">
            <Activity size={20} />
            <div>
              <strong>WebSocket instável</strong>
              <p>{wsError.toString()}</p>
            </div>
          </div>
        )}

        <section className="section">
          <div className="section-header-with-count">
            <div className="section-title">
              <Activity size={18} />
              Estado energético
            </div>
            <div className="device-count">
              {device.name}
            </div>
          </div>

          <div className="metrics-grid">
            {metrics.map((metric) => (
              <article className={`metric-card ${metric.accent}`} key={metric.label}>
                <div className="metric-icon">{metric.icon}</div>
                <div className="metric-label">{metric.label}</div>
                <div className="metric-value">
                  {metric.value}
                  <span>{metric.unit}</span>
                </div>
              </article>
            ))}
          </div>
        </section>

        <section className="section">
          <div className="section-header-with-count">
            <div className="section-title">
              <Activity size={18} />
              Controlo do relé
            </div>
            <div className={`relay-state ${device.relayState ? 'state-on' : 'state-off'}`}>
              {device.relayState ? 'Ligado' : 'Desligado'}
            </div>
          </div>

          <div className="relay-panel card">
            <p>Comanda o relé principal do Shelly Plus 1PM.</p>
            <div className="relay-actions">
              <button
                className="btn btn-relay"
                onClick={handleRelayToggle}
                disabled={isTogglingRelay}
              >
                {isTogglingRelay
                  ? 'A alterar...'
                  : device.relayState ? 'Desligar' : 'Ligar'}
              </button>
              {relayError && <small className="relay-error">{relayError}</small>}
            </div>
          </div>
        </section>

        <section className="section">
          <div className="section-header-with-count">
            <div className="section-title">
              <Thermometer size={18} />
              Temperaturas das sondas
            </div>
            <div className="device-count">
              Shield DS18B20 • {TARGET_SENSORS.length} sensores
            </div>
          </div>

          <div className="temperature-grid">
            {TARGET_SENSORS.map((sensorId) => {
              const reading = device.temperatures.find((sensor) => sensor.sensor === sensorId)
              const temperature = reading?.temperature ?? null
              return (
                <article className="temperature-card" key={sensorId}>
                  <div className="temperature-label">{buildSensorLabel(sensorId)}</div>
                  <div className="temperature-value">
                    {temperature !== null ? (
                      <>
                        {Number(temperature).toFixed(1)}
                        <span>°C</span>
                      </>
                    ) : (
                      <span className="temperature-placeholder">Sem leitura</span>
                    )}
                  </div>
                  <small className="temperature-updated">
                    {reading?.timestamp
                      ? new Date(reading.timestamp).toLocaleTimeString('pt-PT')
                      : 'Aguardando dados'}
                  </small>
                </article>
              )
            })}
          </div>
        </section>

        {isLoading && (
          <p className="loading-copy">A carregar dados iniciais...</p>
        )}
      </main>
    </div>
  )
}

function updateDeviceFromEvent(prev, wsPayload) {
  const { event, data } = wsPayload
  const next = { ...prev }

  if (data.deviceName) {
    next.name = data.deviceName
  }

  switch (event) {
    case 'power': {
      const payload = data.power || {}
      next.power = safeNumber(payload.power)
      next.voltage = safeNumber(payload.voltage)
      next.current = safeNumber(payload.current)
      next.totalEnergy = safeNumber(payload.total)
      next.updatedAt = new Date()
      break
    }

    case 'temperature': {
      const payload = normalizeTemperaturePayload(data.temperature)
      next.temperatures = mergeTemperatureArrays(next.temperatures, payload)
      next.updatedAt = new Date()
      break
    }

    case 'status': {
      next.status = data.status
      next.relayState = deriveRelayState(data.status, next.relayState)
      next.updatedAt = new Date()
      break
    }

    default:
      break
  }

  return next
}

function normalizeTemperaturePayload(payload) {
  if (!payload) {
    return []
  }

  if (Array.isArray(payload.sensors)) {
    return payload.sensors
      .map((reading) => ({
        sensor: typeof reading.sensor === 'number' ? reading.sensor : 0,
        temperature: safeNumber(reading.temperature ?? reading.value),
        timestamp: reading.timestamp || new Date().toISOString()
      }))
      .filter((reading) => reading.temperature !== null && !Number.isNaN(reading.temperature))
  }

  if (typeof payload.temperature === 'number') {
    return [{
      sensor: typeof payload.sensor === 'number' ? payload.sensor : 0,
      temperature: payload.temperature,
      timestamp: payload.timestamp || new Date().toISOString()
    }]
  }

  return []
}

function mergeTemperatureArrays(existing = [], incoming = []) {
  const map = new Map()

  existing.forEach((reading) => {
    map.set(reading.sensor, reading)
  })

  incoming.forEach((reading) => {
    map.set(reading.sensor, reading)
  })

  return Array.from(map.values()).sort((a, b) => a.sensor - b.sensor)
}

function safeNumber(value) {
  if (value === null || value === undefined) {
    return null
  }
  const parsed = Number(value)
  return Number.isNaN(parsed) ? null : parsed
}

function convertWhToKwh(value) {
  if (value === null || value === undefined) {
    return null
  }
  return Number(value) / 1000
}

function deriveRelayState(status, fallback = null) {
  if (!status) return fallback
  if (Array.isArray(status.relays) && status.relays.length > 0) {
    if (typeof status.relays[0].state === 'boolean') {
      return status.relays[0].state
    }
    if (typeof status.relays[0].output === 'boolean') {
      return status.relays[0].output
    }
    if (typeof status.relays[0].ison === 'boolean') {
      return status.relays[0].ison
    }
  }
  if (typeof status.output === 'boolean') {
    return status.output
  }
  if (typeof status.ison === 'boolean') {
    return status.ison
  }
  return fallback
}

export default App
