/**
 * Utilitário de validação de dados
 * Fornece funções reutilizáveis para validar dados antes de enviar
 */

/**
 * Valida se um número é válido e finito
 * @param {any} value - Valor a validar
 * @returns {boolean}
 */
function isValidNumber(value) {
  return (
    value !== null &&
    value !== undefined &&
    typeof value === 'number' &&
    !isNaN(value) &&
    isFinite(value)
  );
}

/**
 * Valida se uma temperatura está num range aceitável
 * @param {number} temp - Temperatura em Celsius
 * @returns {boolean}
 */
function isValidTemperature(temp) {
  if (!isValidNumber(temp)) {
    return false;
  }
  // Range razoável: -50°C a 150°C
  return temp >= -50 && temp <= 150;
}

/**
 * Valida dados de energia
 * @param {Object} powerData - Dados de energia
 * @returns {boolean}
 */
function isValidPowerData(powerData) {
  if (!powerData || typeof powerData !== 'object') {
    return false;
  }

  return (
    isValidNumber(powerData.power) &&
    isValidNumber(powerData.voltage) &&
    isValidNumber(powerData.current) &&
    powerData.power >= 0 &&
    powerData.voltage >= 0 &&
    powerData.current >= 0
  );
}

/**
 * Valida objeto de temperatura completo
 * @param {Object} tempData - Dados de temperatura
 * @returns {boolean}
 */
function isValidTemperatureData(tempData) {
  if (!tempData || typeof tempData !== 'object') {
    return false;
  }

  // Se temperatura for null, é válido (dispositivo sem sensor)
  if (tempData.temperature === null) {
    return true;
  }

  return isValidTemperature(tempData.temperature);
}

/**
 * Sanitiza um número, retornando valor padrão se inválido
 * @param {any} value - Valor a sanitizar
 * @param {number} defaultValue - Valor padrão
 * @returns {number}
 */
function sanitizeNumber(value, defaultValue = 0) {
  if (isValidNumber(value)) {
    return value;
  }
  return defaultValue;
}

/**
 * Valida estrutura completa de evento WebSocket
 * @param {string} event - Tipo de evento
 * @param {Object} data - Dados do evento
 * @returns {Object} - { valid: boolean, reason: string }
 */
function validateWebSocketEvent(event, data) {
  if (!event || typeof event !== 'string') {
    return { valid: false, reason: 'Evento inválido' };
  }

  if (!data || typeof data !== 'object') {
    return { valid: false, reason: 'Dados não são objeto' };
  }

  if (!data.deviceId) {
    return { valid: false, reason: 'deviceId ausente' };
  }

  if (!data.deviceName) {
    return { valid: false, reason: 'deviceName ausente' };
  }

  // Validações específicas por tipo de evento
  switch (event) {
    case 'temperature':
      if (data.temperature && !isValidTemperatureData(data.temperature)) {
        return { valid: false, reason: 'Dados de temperatura inválidos' };
      }
      break;

    case 'power':
      if (data.power && !isValidPowerData(data.power)) {
        return { valid: false, reason: 'Dados de energia inválidos' };
      }
      break;

    case 'status':
      if (!data.status || typeof data.status !== 'object') {
        return { valid: false, reason: 'Status ausente ou inválido' };
      }
      break;
  }

  return { valid: true };
}

module.exports = {
  isValidNumber,
  isValidTemperature,
  isValidPowerData,
  isValidTemperatureData,
  sanitizeNumber,
  validateWebSocketEvent
};
