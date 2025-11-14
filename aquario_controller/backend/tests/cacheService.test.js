const test = require('node:test')
const assert = require('node:assert/strict')
const cacheService = require('../src/services/cache')

const DEVICE_ID = 'test-device'

test('cacheService normaliza payloads com múltiplos sensores', () => {
  cacheService.setTemperature(DEVICE_ID, {
    sensors: [
      { sensor: 0, temperature: 24.5 },
      { sensor: 1, temperature: 25.1 }
    ]
  })

  const cached = cacheService.getTemperature(DEVICE_ID)
  assert.equal(cached.sensorCount, 2)
  assert.equal(cached.sensors.length, 2)
  assert.equal(cached.temperature, 24.5)
})

test('cacheService converte payload legado em formato consistente', () => {
  cacheService.setTemperature(DEVICE_ID, {
    sensor: 3,
    temperature: 20.2
  })

  const cached = cacheService.getTemperature(DEVICE_ID)
  assert.equal(cached.sensorCount, 1)
  assert.equal(cached.sensors[0].sensor, 3)
  assert.equal(cached.sensors[0].temperature, 20.2)
})

test.after(() => {
  cacheService.clearDevice(DEVICE_ID)
})
