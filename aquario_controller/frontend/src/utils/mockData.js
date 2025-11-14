// Mock data for development and testing
// Use this when backend is not available

export const mockDeviceData = {
  power: {
    current_power: 245.8,
    total_energy: 12.456,
    voltage: 230.2,
    current: 1.07
  },
  temperature: [
    {
      id: 'sensor1',
      name: 'Aquário Principal',
      temperature: 26.5,
      humidity: 68,
      location: 'Sala de Estar',
      alert: null
    },
    {
      id: 'sensor2',
      name: 'Aquário Quarentena',
      temperature: 24.2,
      humidity: 72,
      location: 'Escritório',
      alert: null
    },
    {
      id: 'sensor3',
      name: 'Ambiente Externo',
      temperature: 31.8,
      humidity: 45,
      location: 'Exterior',
      alert: 'Temperatura elevada'
    },
    {
      id: 'sensor4',
      name: 'Sump',
      temperature: 25.9,
      humidity: 85,
      location: 'Aquário Principal',
      alert: null
    }
  ],
  relays: [
    {
      id: 'relay1',
      name: 'Bomba Principal',
      state: true,
      power: 45.2,
      energy: 2.345,
      uptime: 86400,
      location: 'Aquário Principal'
    },
    {
      id: 'relay2',
      name: 'Iluminação LED',
      state: true,
      power: 120.5,
      energy: 5.678,
      uptime: 43200,
      location: 'Aquário Principal'
    },
    {
      id: 'relay3',
      name: 'Aquecedor',
      state: false,
      power: 0,
      energy: 3.123,
      uptime: 0,
      location: 'Aquário Principal'
    },
    {
      id: 'relay4',
      name: 'Skimmer',
      state: true,
      power: 25.8,
      energy: 1.890,
      uptime: 172800,
      location: 'Sump'
    },
    {
      id: 'relay5',
      name: 'UV Esterilizador',
      state: false,
      power: 0,
      energy: 0.456,
      uptime: 0,
      location: 'Sump'
    },
    {
      id: 'relay6',
      name: 'Bomba Retorno',
      state: true,
      power: 80.3,
      energy: 4.567,
      uptime: 259200,
      location: 'Sump'
    }
  ]
}

// Simulate real-time data updates
export const generateMockUpdate = () => {
  const data = JSON.parse(JSON.stringify(mockDeviceData)) // Deep clone

  // Vary power slightly
  data.power.current_power += (Math.random() - 0.5) * 20
  data.power.total_energy += Math.random() * 0.01
  data.power.voltage += (Math.random() - 0.5) * 2
  data.power.current = data.power.current_power / data.power.voltage

  // Vary temperatures
  data.temperature = data.temperature.map(sensor => ({
    ...sensor,
    temperature: sensor.temperature + (Math.random() - 0.5) * 0.5,
    humidity: sensor.humidity + (Math.random() - 0.5) * 2
  }))

  // Randomly toggle some relays
  data.relays = data.relays.map(relay => {
    const newRelay = { ...relay }

    if (relay.state) {
      newRelay.power += (Math.random() - 0.5) * 5
      newRelay.energy += Math.random() * 0.001
      newRelay.uptime += 5
    }

    // 5% chance to toggle state
    if (Math.random() < 0.05) {
      newRelay.state = !newRelay.state
      if (!newRelay.state) {
        newRelay.power = 0
        newRelay.uptime = 0
      }
    }

    return newRelay
  })

  return data
}

// Create a mock WebSocket-like interface
export class MockWebSocket {
  constructor(onMessage, interval = 5000) {
    this.onMessage = onMessage
    this.interval = interval
    this.timer = null
    this.connected = false
  }

  connect() {
    console.log('Mock WebSocket: Connecting...')

    setTimeout(() => {
      this.connected = true
      console.log('Mock WebSocket: Connected')

      // Send initial data
      if (this.onMessage) {
        this.onMessage(mockDeviceData)
      }

      // Start sending updates
      this.timer = setInterval(() => {
        if (this.onMessage && this.connected) {
          const update = generateMockUpdate()
          this.onMessage(update)
        }
      }, this.interval)
    }, 1000)
  }

  disconnect() {
    console.log('Mock WebSocket: Disconnecting...')
    if (this.timer) {
      clearInterval(this.timer)
      this.timer = null
    }
    this.connected = false
  }

  isConnected() {
    return this.connected
  }
}

export default {
  mockDeviceData,
  generateMockUpdate,
  MockWebSocket
}
