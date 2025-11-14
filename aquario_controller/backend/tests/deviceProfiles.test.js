const test = require('node:test')
const assert = require('node:assert/strict')
const deviceProfiles = require('../src/config/deviceProfiles')

test('retorna perfil configurado para o Shelly Plus 1PM', () => {
  const profile = deviceProfiles.getProfile('shellyplus1pm-10061ccca184')
  assert.ok(profile)
  assert.equal(profile.temperatureSensors.length, 4)
})

test('retorna null quando não há perfil', () => {
  const profile = deviceProfiles.getProfile('unknown-device')
  assert.equal(profile, null)
})
