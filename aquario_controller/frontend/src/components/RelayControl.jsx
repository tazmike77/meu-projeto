import { useState } from 'react'
import { Power, Zap, AlertCircle, Clock, Activity } from 'lucide-react'
import { toggleRelay } from '../services/api'
import './RelayControl.css'

const RelayControl = ({ data }) => {
  const [loading, setLoading] = useState({})
  const [error, setError] = useState({})

  const handleToggle = async (relayId, currentState) => {
    const newState = !currentState
    setLoading(prev => ({ ...prev, [relayId]: true }))
    setError(prev => ({ ...prev, [relayId]: null }))

    try {
      await toggleRelay(relayId, newState)
    } catch (err) {
      setError(prev => ({
        ...prev,
        [relayId]: err.message || 'Erro ao alterar estado do relé'
      }))
      console.error('Error toggling relay:', err)
    } finally {
      setLoading(prev => ({ ...prev, [relayId]: false }))
    }
  }

  const formatUptime = (seconds) => {
    if (!seconds) return 'N/A'

    const days = Math.floor(seconds / 86400)
    const hours = Math.floor((seconds % 86400) / 3600)
    const minutes = Math.floor((seconds % 3600) / 60)

    if (days > 0) return `${days}d ${hours}h`
    if (hours > 0) return `${hours}h ${minutes}m`
    return `${minutes}m`
  }

  if (!data || !Array.isArray(data) || data.length === 0) {
    return (
      <div className="relay-loading">
        <Activity className="spin" size={32} />
        <p>A carregar dados dos relés...</p>
      </div>
    )
  }

  return (
    <div className="relay-control">
      <div className="relay-grid">
        {data.map((relay) => {
          const isOn = relay.state === true || relay.state === 'on'
          const isLoading = loading[relay.id]
          const hasError = error[relay.id]

          return (
            <div
              key={relay.id}
              className={`relay-card ${isOn ? 'relay-on' : 'relay-off'} ${
                isLoading ? 'relay-loading' : ''
              }`}
            >
              {/* Header */}
              <div className="relay-header">
                <div className="relay-info">
                  <Zap
                    size={20}
                    className={`relay-icon ${isOn ? 'icon-on' : 'icon-off'}`}
                  />
                  <div>
                    <h3 className="relay-name">{relay.name || `Relé ${relay.id}`}</h3>
                    <span className="relay-id">ID: {relay.id}</span>
                  </div>
                </div>
                <div className={`relay-status-badge ${isOn ? 'badge-on' : 'badge-off'}`}>
                  <div className="status-indicator" />
                  <span>{isOn ? 'LIGADO' : 'DESLIGADO'}</span>
                </div>
              </div>

              {/* Toggle Switch */}
              <div className="relay-control-section">
                <button
                  className={`relay-toggle ${isOn ? 'toggle-on' : 'toggle-off'}`}
                  onClick={() => handleToggle(relay.id, isOn)}
                  disabled={isLoading}
                  aria-label={`${isOn ? 'Desligar' : 'Ligar'} ${relay.name || `Relé ${relay.id}`}`}
                >
                  <div className="toggle-track">
                    <div className="toggle-thumb">
                      {isLoading ? (
                        <Activity size={16} className="spin" />
                      ) : (
                        <Power size={16} />
                      )}
                    </div>
                  </div>
                  <span className="toggle-label">
                    {isLoading
                      ? 'A processar...'
                      : isOn
                      ? 'Clique para desligar'
                      : 'Clique para ligar'}
                  </span>
                </button>
              </div>

              {/* Error Message */}
              {hasError && (
                <div className="relay-error">
                  <AlertCircle size={14} />
                  <span>{hasError}</span>
                </div>
              )}

              {/* Stats */}
              <div className="relay-stats">
                {relay.power !== undefined && (
                  <div className="relay-stat">
                    <span className="stat-label">Potência</span>
                    <span className="stat-value">
                      {relay.power.toFixed(1)} W
                    </span>
                  </div>
                )}

                {relay.energy !== undefined && (
                  <div className="relay-stat">
                    <span className="stat-label">Energia</span>
                    <span className="stat-value">
                      {relay.energy.toFixed(3)} kWh
                    </span>
                  </div>
                )}

                {relay.uptime !== undefined && (
                  <div className="relay-stat">
                    <Clock size={14} />
                    <span className="stat-label">Tempo ativo</span>
                    <span className="stat-value">
                      {formatUptime(relay.uptime)}
                    </span>
                  </div>
                )}
              </div>

              {/* Footer */}
              {relay.location && (
                <div className="relay-footer">
                  <span className="relay-location">{relay.location}</span>
                </div>
              )}
            </div>
          )
        })}
      </div>
    </div>
  )
}

export default RelayControl
