import { useState, useEffect } from 'react'
import { Thermometer, TrendingUp, TrendingDown, AlertTriangle, Activity } from 'lucide-react'
import { Line } from 'react-chartjs-2'
import './Temperature.css'

const Temperature = ({ data }) => {
  const [tempHistory, setTempHistory] = useState({})
  const maxDataPoints = 30

  useEffect(() => {
    if (data && Array.isArray(data)) {
      const newHistory = { ...tempHistory }

      data.forEach(sensor => {
        if (sensor.id && sensor.temperature !== undefined) {
          const history = newHistory[sensor.id] || []
          history.push({
            time: new Date().toLocaleTimeString('pt-PT', {
              hour: '2-digit',
              minute: '2-digit',
              second: '2-digit'
            }),
            value: sensor.temperature
          })
          newHistory[sensor.id] = history.slice(-maxDataPoints)
        }
      })

      setTempHistory(newHistory)
    }
  }, [data])

  const getTemperatureStatus = (temp) => {
    if (temp < 15) return { status: 'cold', color: '#06b6d4', label: 'Frio', icon: TrendingDown }
    if (temp < 25) return { status: 'normal', color: '#10b981', label: 'Normal', icon: Thermometer }
    if (temp < 30) return { status: 'warm', color: '#f59e0b', label: 'Quente', icon: TrendingUp }
    return { status: 'hot', color: '#ef4444', label: 'Muito Quente', icon: AlertTriangle }
  }

  const getChartData = (history, color) => ({
    labels: history.map(h => h.time),
    datasets: [{
      data: history.map(h => h.value),
      borderColor: color,
      backgroundColor: `${color}33`,
      borderWidth: 2,
      fill: true,
      tension: 0.4,
      pointRadius: 2,
      pointHoverRadius: 4,
      pointBackgroundColor: color,
      pointBorderColor: '#fff',
      pointBorderWidth: 1
    }]
  })

  const getChartOptions = (sensorName) => ({
    responsive: true,
    maintainAspectRatio: false,
    plugins: {
      legend: {
        display: false
      },
      title: {
        display: true,
        text: `Histórico - ${sensorName}`,
        color: 'var(--text-primary)',
        font: {
          size: 13,
          weight: '600'
        }
      },
      tooltip: {
        backgroundColor: 'var(--bg-secondary)',
        titleColor: 'var(--text-primary)',
        bodyColor: 'var(--text-secondary)',
        borderColor: 'var(--border-color)',
        borderWidth: 1,
        padding: 10,
        displayColors: false,
        callbacks: {
          label: (context) => `${context.parsed.y.toFixed(1)}°C`
        }
      }
    },
    scales: {
      x: {
        display: false
      },
      y: {
        beginAtZero: false,
        grid: {
          color: 'var(--border-color)',
          drawBorder: false
        },
        ticks: {
          color: 'var(--text-tertiary)',
          font: {
            size: 10
          },
          callback: (value) => `${value}°C`
        }
      }
    },
    interaction: {
      intersect: false,
      mode: 'index'
    }
  })

  if (!data || !Array.isArray(data) || data.length === 0) {
    return (
      <div className="temperature-loading">
        <Activity className="spin" size={32} />
        <p>A carregar dados de temperatura...</p>
      </div>
    )
  }

  return (
    <div className="temperature-section">
      <div className="temperature-grid">
        {data.map((sensor) => {
          const { status, color, label, icon: StatusIcon } = getTemperatureStatus(sensor.temperature)
          const history = tempHistory[sensor.id] || []
          const hasHistory = history.length > 1

          // Calculate trend
          let trend = null
          if (history.length >= 2) {
            const lastTwo = history.slice(-2)
            const diff = lastTwo[1].value - lastTwo[0].value
            if (Math.abs(diff) > 0.1) {
              trend = diff > 0 ? 'up' : 'down'
            }
          }

          return (
            <div key={sensor.id} className={`temp-card temp-${status}`}>
              <div className="temp-header">
                <div className="temp-info">
                  <StatusIcon size={20} style={{ color }} />
                  <div>
                    <h3 className="temp-name">{sensor.name || `Sensor ${sensor.id}`}</h3>
                    <span className="temp-status-label" style={{ color }}>
                      {label}
                    </span>
                  </div>
                </div>
                {trend && (
                  <div className={`temp-trend trend-${trend}`}>
                    {trend === 'up' ? (
                      <TrendingUp size={16} />
                    ) : (
                      <TrendingDown size={16} />
                    )}
                  </div>
                )}
              </div>

              <div className="temp-reading">
                <span className="temp-value" style={{ color }}>
                  {sensor.temperature.toFixed(1)}
                </span>
                <span className="temp-unit">°C</span>
              </div>

              {sensor.humidity !== undefined && (
                <div className="temp-extra">
                  <span className="temp-extra-label">Humidade:</span>
                  <span className="temp-extra-value">{sensor.humidity.toFixed(1)}%</span>
                </div>
              )}

              {hasHistory && (
                <div className="temp-chart-mini">
                  <Line
                    data={getChartData(history, color)}
                    options={getChartOptions(sensor.name || `Sensor ${sensor.id}`)}
                  />
                </div>
              )}

              {sensor.alert && (
                <div className="temp-alert">
                  <AlertTriangle size={14} />
                  <span>Alerta: {sensor.alert}</span>
                </div>
              )}

              <div className="temp-footer">
                <span className="temp-location">
                  {sensor.location || 'Localização não definida'}
                </span>
              </div>
            </div>
          )
        })}
      </div>
    </div>
  )
}

export default Temperature
