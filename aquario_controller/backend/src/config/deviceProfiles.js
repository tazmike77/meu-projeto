/**
 * Configura perfis específicos de dispositivos Shelly.
 * Use este mapa para adicionar metadados, como sensores extras.
 */
const DEVICE_PROFILES = {
  'shellyplus1pm-10061ccca184': {
    displayName: 'Shelly Plus 1PM Aquário',
    description: 'Controlador principal com shield de 4 sondas DS18B20',
    temperatureSensors: [0, 1, 2, 3],
    powerMeters: [0],
    tags: ['aquario', 'sensor-shield', 'critico']
  }
};

/**
 * Obtém um perfil configurado para o deviceId informado.
 * @param {string} deviceId
 * @returns {Object|null}
 */
function getProfile(deviceId) {
  if (!deviceId) {
    return null;
  }

  return DEVICE_PROFILES[deviceId] || null;
}

/**
 * Exponibiliza perfis para testes/monitorização.
 */
module.exports = {
  getProfile,
  profiles: DEVICE_PROFILES
};
