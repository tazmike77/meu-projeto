const logger = require('./logger');

/**
 * Monitor de eventos WebSocket para debugging
 * Loga todos os eventos enviados para facilitar diagnóstico
 */
class WebSocketMonitor {
  constructor() {
    this.enabled = process.env.WS_DEBUG === 'true';
    this.eventCount = {
      status: 0,
      temperature: 0,
      power: 0,
      invalid: 0
    };
    this.invalidEvents = [];
  }

  /**
   * Loga evento sendo enviado
   * @param {string} event - Tipo de evento
   * @param {Object} data - Dados do evento
   * @param {boolean} valid - Se evento é válido
   */
  logEvent(event, data, valid = true) {
    if (!this.enabled) {
      return;
    }

    if (valid) {
      this.eventCount[event] = (this.eventCount[event] || 0) + 1;
      logger.debug(`[WS Monitor] ${event} enviado:`, {
        deviceId: data.deviceId,
        deviceName: data.deviceName,
        dataKeys: Object.keys(data),
        timestamp: new Date().toISOString()
      });
    } else {
      this.eventCount.invalid++;
      const invalidEntry = {
        event,
        data,
        timestamp: new Date().toISOString()
      };
      this.invalidEvents.push(invalidEntry);

      // Mantém apenas últimos 50 eventos inválidos
      if (this.invalidEvents.length > 50) {
        this.invalidEvents.shift();
      }

      logger.warn(`[WS Monitor] Evento INVÁLIDO bloqueado:`, invalidEntry);
    }
  }

  /**
   * Retorna estatísticas
   * @returns {Object}
   */
  getStats() {
    return {
      enabled: this.enabled,
      eventCount: { ...this.eventCount },
      lastInvalidEvents: this.invalidEvents.slice(-10)
    };
  }

  /**
   * Reseta estatísticas
   */
  reset() {
    this.eventCount = {
      status: 0,
      temperature: 0,
      power: 0,
      invalid: 0
    };
    this.invalidEvents = [];
    logger.info('[WS Monitor] Estatísticas resetadas');
  }
}

module.exports = new WebSocketMonitor();
