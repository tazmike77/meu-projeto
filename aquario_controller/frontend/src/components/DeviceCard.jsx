import { useState, useEffect } from 'react'
import {
  Zap,
  Thermometer,
  Power,
  Activity,
  TrendingUp,
  TrendingDown,
  AlertCircle,
  WifiOff,
  Clock
} from 'lucide-react'
import { Line } from 'react-chartjs-2'
import { toggleDeviceRelay } from '../services/api'
import './DeviceCard.css'

/**
 * Componente DeviceCard - Card unificado para exibir informações completas de um dispositivo Shelly
 *
 * Props:
 * - device: objeto com todos os dados do dispositivo (power, temperature, relay, status)
 * - onRelayToggle: callback opcional quando o relé é acionado
 */
const DeviceCard = ({ device, onRelayToggle }) => {
  // Validação crítica: previne crashes se device for inválido
  if (!device || typeof device !== 'object') {
    console.error('[DeviceCard] Device inválido:', device)
    return null
  }

  if (!device.id) {
    console.error('[DeviceCard] Device sem ID:', device)
    return null
  }

  const [isTogglingRelay, setIsTogglingRelay] = useState(false)
  const [relayError, setRelayError] = useState(null)
  const [history, setHistory] = useState({
    power: [],
    temperature: []
  })

  const maxHistoryPoints = 20

  // Atualiza histórico quando dados mudam
  useEffect(() => {
    // Validação de segurança: verifica se device existe
    if (!device || !device.id) return

    try {
      const now = new Date().toLocaleTimeString('pt-PT', {
        hour: '2-digit',
        minute: '2-digit',
        second: '2-digit'
      })

      setHistory(prev => {
        const newHistory = { ...prev }

        // Adiciona ponto ao histórico de potência com validação
        if (typeof device.power === 'number' && !isNaN(device.power)) {
          newHistory.power = [...prev.power, { time: now, value: device.power }]
            .slice(-maxHistoryPoints)
        }

        // Adiciona ponto ao histórico de temperatura com validação
        if (typeof device.temperature === 'number' && !isNaN(device.temperature)) {
          newHistory.temperature = [...prev.temperature, { time: now, value: device.temperature }]
            .slice(-maxHistoryPoints)
        }

        return newHistory
      })
    } catch (error) {
      console.error(`[DeviceCard ${device.id}] Erro ao atualizar histórico:`, error)
    }
  }, [device.power, device.temperature, device.id])

  // Handler para toggle do relé
  const handleRelayToggle = async () => {
    if (!device.id || isTogglingRelay) return

    setIsTogglingRelay(true)
    setRelayError(null)

    try {
      const newState = !device.relayState
      await toggleDeviceRelay(device.id, newState ? 'on' : 'off')

      if (onRelayToggle) {
        onRelayToggle(device.id, newState)
      }
    } catch (error) {
      console.error('Erro ao alternar relé:', error)
      setRelayError(error.message || 'Erro ao alternar relé')

      // Limpa erro após 3 segundos
      setTimeout(() => setRelayError(null), 3000)
    } finally {
      setIsTogglingRelay(false)
    }
  }

  // Configuração de gráfico mini com validação robusta
  const getChartData = (historyData, color) => {
    // Validação de segurança
    if (!Array.isArray(historyData) || historyData.length === 0) {
      return {
        labels: [],
        datasets: [{
          data: [],
          borderColor: color,
          backgroundColor: `${color}22`,
          borderWidth: 2,
          fill: true,
          tension: 0.4,
          pointRadius: 0
        }]
      }
    }

    try {
      return {
        labels: historyData.map(h => h?.time || ''),
        datasets: [{
          data: historyData.map(h => (typeof h?.value === 'number' ? h.value : 0)),
          borderColor: color,
          backgroundColor: `${color}22`,
          borderWidth: 2,
          fill: true,
          tension: 0.4,
          pointRadius: 0,
          pointHoverRadius: 3,
          pointBackgroundColor: color,
          pointBorderColor: '#fff',
          pointBorderWidth: 1
        }]
      }
    } catch (error) {
      console.error('[DeviceCard] Erro ao criar dados do gráfico:', error)
      return {
        labels: [],
        datasets: [{
          data: [],
          borderColor: color,
          backgroundColor: `${color}22`,
          borderWidth: 2,
          fill: true,
          tension: 0.4,
          pointRadius: 0
        }]
      }
    }
  }

  const chartOptions = {
    responsive: true,
    maintainAspectRatio: false,
    plugins: {
      legend: { display: false },
      tooltip: { enabled: false }
    },
    scales: {
      x: { display: false },
      y: { display: false }
    },
    interaction: { intersect: false }
  }

  // Determina status de temperatura
  const getTemperatureStatus = (temp) => {
    if (temp === undefined || temp === null) return null
    if (temp < 15) return { status: 'cold', color: '#06b6d4', label: 'Frio' }
    if (temp < 25) return { status: 'normal', color: '#10b981', label: 'Normal' }
    if (temp < 30) return { status: 'warm', color: '#f59e0b', label: 'Quente' }
    return { status: 'hot', color: '#ef4444', label: 'Muito Quente' }
  }

  // Determina status de potência
  const getPowerStatus = (power) => {
    if (power === undefined || power === null) return null
    if (power < 100) return 'low'
    if (power < 500) return 'medium'
    return 'high'
  }

  // Calcula tendência de temperatura
  const getTemperatureTrend = () => {
    if (history.temperature.length < 2) return null
    const recent = history.temperature.slice(-2)
    const diff = recent[1].value - recent[0].value
    if (Math.abs(diff) < 0.1) return null
    return diff > 0 ? 'up' : 'down'
  }

  const isOnline = device.online !== false
  const hasRelay = device.hasRelay !== false
  const hasPower = device.power !== undefined && device.power !== null
  const hasTemperature = device.temperature !== undefined && device.temperature !== null
  const isRelayOn = device.relayState === true
  const tempStatus = getTemperatureStatus(device.temperature)
  const powerStatus = getPowerStatus(device.power)
  const tempTrend = getTemperatureTrend()

  return (
    <div className={`device-card ${!isOnline ? 'device-offline' : ''}`}>
      {/* Header com nome e status */}
      <div className="device-header">
        <div className="device-info">
          <h3 className="device-name">{device.name || `Dispositivo ${device.id}`}</h3>
          <span className="device-id">ID: {device.id}</span>
        </div>
        <div className="device-status-indicators">
          {!isOnline && (
            <div className="status-badge status-offline">
              <WifiOff size={14} />
              <span>Offline</span>
            </div>
          )}
          {hasRelay && (
            <div className={`status-badge status-relay ${isRelayOn ? 'relay-on' : 'relay-off'}`}>
              <div className="status-indicator-dot" />
              <span>{isRelayOn ? 'LIGADO' : 'DESLIGADO'}</span>
            </div>
          )}
        </div>
      </div>

      {/* Controlo de Relé */}
      {hasRelay && isOnline && (
        <div className="device-relay-control">
          <button
            className={`relay-toggle-btn ${isRelayOn ? 'btn-on' : 'btn-off'}`}
            onClick={handleRelayToggle}
            disabled={isTogglingRelay}
            aria-label={`${isRelayOn ? 'Desligar' : 'Ligar'} ${device.name}`}
          >
            <div className="toggle-track">
              <div className="toggle-thumb">
                {isTogglingRelay ? (
                  <Activity size={16} className="spin" />
                ) : (
                  <Power size={16} />
                )}
              </div>
            </div>
            <span className="toggle-label">
              {isTogglingRelay
                ? 'A processar...'
                : isRelayOn
                ? 'Clique para desligar'
                : 'Clique para ligar'}
            </span>
          </button>
          {relayError && (
            <div className="relay-error">
              <AlertCircle size={14} />
              <span>{relayError}</span>
            </div>
          )}
        </div>
      )}

      {/* Dados de Potência */}
      {hasPower && (
        <div className="device-section power-section">
          <div className="section-header">
            <Zap size={16} className="section-icon" />
            <span className="section-title">Energia</span>
          </div>
          <div className="power-stats">
            <div className={`stat-item stat-power ${powerStatus}`}>
              <span className="stat-label">Potência</span>
              <span className="stat-value">
                {device.power.toFixed(2)}
                <span className="stat-unit">W</span>
              </span>
            </div>
            {device.voltage !== undefined && (
              <div className="stat-item">
                <span className="stat-label">Tensão</span>
                <span className="stat-value">
                  {device.voltage.toFixed(1)}
                  <span className="stat-unit">V</span>
                </span>
              </div>
            )}
            {device.current !== undefined && (
              <div className="stat-item">
                <span className="stat-label">Corrente</span>
                <span className="stat-value">
                  {device.current.toFixed(2)}
                  <span className="stat-unit">A</span>
                </span>
              </div>
            )}
            {device.totalEnergy !== undefined && (
              <div className="stat-item stat-energy">
                <span className="stat-label">Total</span>
                <span className="stat-value">
                  {device.totalEnergy.toFixed(3)}
                  <span className="stat-unit">kWh</span>
                </span>
              </div>
            )}
          </div>
          {history.power.length > 1 && (
            <div className="mini-chart">
              {(() => {
                try {
                  return <Line data={getChartData(history.power, '#0ea5e9')} options={chartOptions} />
                } catch (error) {
                  console.error('[DeviceCard] Erro ao renderizar gráfico de potência:', error)
                  return <div className="chart-error">Erro no gráfico</div>
                }
              })()}
            </div>
          )}
        </div>
      )}

      {/* Dados de Temperatura */}
      {hasTemperature && tempStatus && (
        <div className="device-section temperature-section">
          <div className="section-header">
            <Thermometer size={16} className="section-icon" style={{ color: tempStatus.color }} />
            <span className="section-title">Temperatura</span>
            {tempTrend && (
              <div className={`temp-trend trend-${tempTrend}`}>
                {tempTrend === 'up' ? <TrendingUp size={14} /> : <TrendingDown size={14} />}
              </div>
            )}
          </div>
          <div className="temperature-reading">
            <span className="temp-value" style={{ color: tempStatus.color }}>
              {device.temperature.toFixed(1)}
            </span>
            <span className="temp-unit">°C</span>
            <span className="temp-status-label" style={{ color: tempStatus.color }}>
              {tempStatus.label}
            </span>
          </div>
          {history.temperature.length > 1 && (
            <div className="mini-chart">
              {(() => {
                try {
                  return <Line data={getChartData(history.temperature, tempStatus.color)} options={chartOptions} />
                } catch (error) {
                  console.error('[DeviceCard] Erro ao renderizar gráfico de temperatura:', error)
                  return <div className="chart-error">Erro no gráfico</div>
                }
              })()}
            </div>
          )}
        </div>
      )}

      {/* Footer com última atualização */}
      <div className="device-footer">
        <Clock size={12} />
        <span className="last-update">
          {device.lastUpdate
            ? `Atualizado: ${new Date(device.lastUpdate).toLocaleTimeString('pt-PT')}`
            : 'Sem atualizações'}
        </span>
      </div>
    </div>
  )
}

export default DeviceCard
