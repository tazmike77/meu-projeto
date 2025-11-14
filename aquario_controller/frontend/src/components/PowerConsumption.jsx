import { useState, useEffect, useRef } from 'react'
import { Zap, TrendingUp, Activity, AlertCircle } from 'lucide-react'
import { Line } from 'react-chartjs-2'
import {
  Chart as ChartJS,
  CategoryScale,
  LinearScale,
  PointElement,
  LineElement,
  Title,
  Tooltip,
  Legend,
  Filler
} from 'chart.js'
import './PowerConsumption.css'

ChartJS.register(
  CategoryScale,
  LinearScale,
  PointElement,
  LineElement,
  Title,
  Tooltip,
  Legend,
  Filler
)

const PowerConsumption = ({ data }) => {
  const [powerHistory, setPowerHistory] = useState([])
  const [energyHistory, setEnergyHistory] = useState([])
  const maxDataPoints = 20

  useEffect(() => {
    if (data?.current_power !== undefined) {
      setPowerHistory(prev => {
        const newData = [...prev, {
          time: new Date().toLocaleTimeString('pt-PT', {
            hour: '2-digit',
            minute: '2-digit',
            second: '2-digit'
          }),
          value: data.current_power
        }]
        return newData.slice(-maxDataPoints)
      })
    }

    if (data?.total_energy !== undefined) {
      setEnergyHistory(prev => {
        const newData = [...prev, {
          time: new Date().toLocaleTimeString('pt-PT', {
            hour: '2-digit',
            minute: '2-digit',
            second: '2-digit'
          }),
          value: data.total_energy
        }]
        return newData.slice(-maxDataPoints)
      })
    }
  }, [data])

  const getChartOptions = (title, unit, color) => ({
    responsive: true,
    maintainAspectRatio: false,
    plugins: {
      legend: {
        display: false
      },
      title: {
        display: true,
        text: title,
        color: 'var(--text-primary)',
        font: {
          size: 14,
          weight: '600'
        }
      },
      tooltip: {
        backgroundColor: 'var(--bg-secondary)',
        titleColor: 'var(--text-primary)',
        bodyColor: 'var(--text-secondary)',
        borderColor: 'var(--border-color)',
        borderWidth: 1,
        padding: 12,
        displayColors: false,
        callbacks: {
          label: (context) => `${context.parsed.y.toFixed(2)} ${unit}`
        }
      }
    },
    scales: {
      x: {
        grid: {
          color: 'var(--border-color)',
          drawBorder: false
        },
        ticks: {
          color: 'var(--text-tertiary)',
          maxRotation: 45,
          minRotation: 45,
          font: {
            size: 10
          }
        }
      },
      y: {
        beginAtZero: true,
        grid: {
          color: 'var(--border-color)',
          drawBorder: false
        },
        ticks: {
          color: 'var(--text-tertiary)',
          font: {
            size: 10
          },
          callback: (value) => `${value} ${unit}`
        }
      }
    },
    interaction: {
      intersect: false,
      mode: 'index'
    }
  })

  const createChartData = (history, color) => ({
    labels: history.map(h => h.time),
    datasets: [{
      data: history.map(h => h.value),
      borderColor: color,
      backgroundColor: `${color}33`,
      borderWidth: 2,
      fill: true,
      tension: 0.4,
      pointRadius: 3,
      pointHoverRadius: 5,
      pointBackgroundColor: color,
      pointBorderColor: '#fff',
      pointBorderWidth: 2,
      pointHoverBackgroundColor: color,
      pointHoverBorderColor: '#fff',
      pointHoverBorderWidth: 2
    }]
  })

  const currentPower = data?.current_power ?? 0
  const totalEnergy = data?.total_energy ?? 0
  const voltage = data?.voltage ?? 0
  const current = data?.current ?? 0

  // Verifica se tem dados válidos (pelo menos um campo diferente de zero)
  const hasData = currentPower > 0 || totalEnergy > 0 || voltage > 0

  if (!hasData) {
    return (
      <div className="power-loading">
        <Activity className="spin" size={32} />
        <p>A aguardar dados de energia...</p>
      </div>
    )
  }

  const getPowerStatus = (power) => {
    if (power < 100) return 'low'
    if (power < 500) return 'medium'
    return 'high'
  }

  return (
    <div className="power-consumption">
      {/* Stats Cards */}
      <div className="power-stats">
        <div className={`stat-card power-card ${getPowerStatus(currentPower)}`}>
          <div className="stat-header">
            <Zap size={20} />
            <span className="stat-label">Potência Atual</span>
          </div>
          <div className="stat-value">
            {currentPower.toFixed(2)}
            <span className="stat-unit">W</span>
          </div>
          <div className="stat-footer">
            <Activity size={14} />
            <span>Em tempo real</span>
          </div>
        </div>

        <div className="stat-card energy-card">
          <div className="stat-header">
            <TrendingUp size={20} />
            <span className="stat-label">Energia Consumida</span>
          </div>
          <div className="stat-value">
            {totalEnergy.toFixed(3)}
            <span className="stat-unit">kWh</span>
          </div>
          <div className="stat-footer">
            <span>Total acumulado</span>
          </div>
        </div>

        <div className="stat-card voltage-card">
          <div className="stat-header">
            <AlertCircle size={20} />
            <span className="stat-label">Tensão</span>
          </div>
          <div className="stat-value">
            {voltage.toFixed(1)}
            <span className="stat-unit">V</span>
          </div>
          <div className="stat-footer">
            <span>Corrente: {current.toFixed(2)} A</span>
          </div>
        </div>
      </div>

      {/* Charts */}
      <div className="power-charts">
        <div className="chart-container">
          <Line
            data={createChartData(powerHistory, '#0ea5e9')}
            options={getChartOptions('Histórico de Potência', 'W', '#0ea5e9')}
          />
        </div>

        <div className="chart-container">
          <Line
            data={createChartData(energyHistory, '#10b981')}
            options={getChartOptions('Histórico de Energia', 'kWh', '#10b981')}
          />
        </div>
      </div>
    </div>
  )
}

export default PowerConsumption
