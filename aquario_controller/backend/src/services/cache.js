const NodeCache = require('node-cache');
const logger = require('../utils/logger');

/**
 * Serviço de cache para armazenar dados recentes de dispositivos
 * Utiliza TTL diferenciado para diferentes tipos de dados
 */
class CacheService {
  constructor() {
    // Cache para status geral (TTL: 10 segundos)
    this.statusCache = new NodeCache({
      stdTTL: 10,
      checkperiod: 15,
      useClones: false
    });

    // Cache para temperatura (TTL: 30 segundos)
    this.temperatureCache = new NodeCache({
      stdTTL: 30,
      checkperiod: 35,
      useClones: false
    });

    // Cache para energia (TTL: 5 segundos)
    this.powerCache = new NodeCache({
      stdTTL: 5,
      checkperiod: 10,
      useClones: false
    });

    // Cache para histórico (mantém últimas 100 leituras por dispositivo)
    this.historyCache = new Map();
    this.maxHistorySize = 100;

    this.setupEventListeners();
  }

  /**
   * Configura listeners para eventos de cache
   */
  setupEventListeners() {
    this.statusCache.on('expired', (key, value) => {
      logger.debug(`Cache de status expirado: ${key}`);
    });

    this.temperatureCache.on('expired', (key, value) => {
      logger.debug(`Cache de temperatura expirado: ${key}`);
    });

    this.powerCache.on('expired', (key, value) => {
      logger.debug(`Cache de energia expirado: ${key}`);
    });
  }

  /**
   * Armazena status de um dispositivo
   * @param {string} deviceId - ID do dispositivo
   * @param {Object} status - Dados de status
   */
  setStatus(deviceId, status) {
    const key = `status:${deviceId}`;
    this.statusCache.set(key, {
      ...status,
      timestamp: new Date().toISOString()
    });
    logger.debug(`Status em cache: ${deviceId}`);
  }

  /**
   * Obtém status de um dispositivo
   * @param {string} deviceId - ID do dispositivo
   * @returns {Object|null} - Status ou null
   */
  getStatus(deviceId) {
    const key = `status:${deviceId}`;
    return this.statusCache.get(key);
  }

  /**
   * Armazena leitura de temperatura
   * @param {string} deviceId - ID do dispositivo
   * @param {Object} data - Dados de temperatura
   */
  setTemperature(deviceId, data) {
    const key = `temp:${deviceId}`;
    const normalized = this.normalizeTemperaturePayload(data);

    if (!normalized) {
      logger.warn(`Payload de temperatura inválido para ${deviceId}`);
      return;
    }

    const dataWithTimestamp = {
      ...normalized,
      timestamp: new Date().toISOString()
    };

    this.temperatureCache.set(key, dataWithTimestamp);
    this.addToHistory(deviceId, 'temperature', dataWithTimestamp);

    if (typeof dataWithTimestamp.temperature === 'number') {
      logger.debug(`Temperatura em cache: ${deviceId} = ${dataWithTimestamp.temperature}°C`);
    } else {
      logger.debug(`Temperatura em cache: ${deviceId} (${dataWithTimestamp.sensors.length} sensores)`);
    }
  }

  /**
   * Obtém leitura de temperatura
   * @param {string} deviceId - ID do dispositivo
   * @returns {Object|null} - Dados de temperatura ou null
   */
  getTemperature(deviceId) {
    const key = `temp:${deviceId}`;
    return this.temperatureCache.get(key);
  }

  /**
   * Armazena dados de energia
   * @param {string} deviceId - ID do dispositivo
   * @param {Object} data - Dados de energia
   */
  setPower(deviceId, data) {
    const key = `power:${deviceId}`;
    const dataWithTimestamp = {
      ...data,
      timestamp: new Date().toISOString()
    };

    this.powerCache.set(key, dataWithTimestamp);
    this.addToHistory(deviceId, 'power', dataWithTimestamp);
    logger.debug(`Energia em cache: ${deviceId} = ${data.power}W`);
  }

  /**
   * Obtém dados de energia
   * @param {string} deviceId - ID do dispositivo
   * @returns {Object|null} - Dados de energia ou null
   */
  getPower(deviceId) {
    const key = `power:${deviceId}`;
    return this.powerCache.get(key);
  }

  /**
   * Adiciona entrada ao histórico
   * @param {string} deviceId - ID do dispositivo
   * @param {string} type - Tipo de dado (temperature, power)
   * @param {Object} data - Dados
   */
  addToHistory(deviceId, type, data) {
    const key = `${deviceId}:${type}`;

    if (!this.historyCache.has(key)) {
      this.historyCache.set(key, []);
    }

    const history = this.historyCache.get(key);
    history.push(data);

    // Mantém apenas as últimas N entradas
    if (history.length > this.maxHistorySize) {
      history.shift();
    }
  }

  /**
   * Obtém histórico de um dispositivo
   * @param {string} deviceId - ID do dispositivo
   * @param {string} type - Tipo de dado
   * @param {number} limit - Número máximo de entradas
   * @returns {Array} - Histórico
   */
  getHistory(deviceId, type, limit = 50) {
    const key = `${deviceId}:${type}`;
    const history = this.historyCache.get(key) || [];

    if (limit && limit < history.length) {
      return history.slice(-limit);
    }

    return history;
  }

  /**
   * Limpa cache de um dispositivo específico
   * @param {string} deviceId - ID do dispositivo
   */
  clearDevice(deviceId) {
    this.statusCache.del(`status:${deviceId}`);
    this.temperatureCache.del(`temp:${deviceId}`);
    this.powerCache.del(`power:${deviceId}`);

    // Limpa histórico
    for (const key of this.historyCache.keys()) {
      if (key.startsWith(`${deviceId}:`)) {
        this.historyCache.delete(key);
      }
    }

    logger.info(`Cache limpo para dispositivo: ${deviceId}`);
  }

  /**
   * Limpa todo o cache
   */
  clearAll() {
    this.statusCache.flushAll();
    this.temperatureCache.flushAll();
    this.powerCache.flushAll();
    this.historyCache.clear();
    logger.info('Todo o cache foi limpo');
  }

  /**
   * Obtém estatísticas do cache
   * @returns {Object} - Estatísticas
   */
  getStats() {
    return {
      status: this.statusCache.getStats(),
      temperature: this.temperatureCache.getStats(),
      power: this.powerCache.getStats(),
      historyDevices: this.historyCache.size
    };
  }

  /**
   * Verifica se existe dado em cache
   * @param {string} deviceId - ID do dispositivo
   * @param {string} type - Tipo (status, temperature, power)
   * @returns {boolean}
   */
  has(deviceId, type) {
    const key = `${type}:${deviceId}`;
    switch (type) {
      case 'status':
        return this.statusCache.has(key);
      case 'temperature':
        return this.temperatureCache.has(key);
      case 'power':
        return this.powerCache.has(key);
      default:
        return false;
    }
  }

  /**
   * Normaliza payloads de temperatura para sempre possuir array de sensores.
   * @param {Object|Array} data
   * @returns {Object|null}
   */
  normalizeTemperaturePayload(data) {
    if (!data) {
      return null;
    }

    if (Array.isArray(data)) {
      return {
        sensors: data,
        temperature: data[0]?.temperature ?? data[0]?.value ?? null,
        sensorCount: data.length
      };
    }

    if (Array.isArray(data.sensors)) {
      return {
        ...data,
        temperature: data.temperature ?? data.sensors[0]?.temperature ?? data.sensors[0]?.value ?? null,
        sensorCount: data.sensors.length
      };
    }

    if (typeof data.temperature !== 'undefined') {
      return {
        ...data,
        sensors: [{
          temperature: data.temperature,
          sensor: data.sensor ?? 0,
          unit: data.unit ?? 'C',
          timestamp: data.timestamp
        }],
        sensorCount: 1
      };
    }

    return null;
  }
}

module.exports = new CacheService();
