const logger = require('../utils/logger');
const shellyClient = require('./shelly-client');
const cacheService = require('./cache');
const discoveryService = require('./discovery');
const influxService = require('./influx');

/**
 * Serviço de polling inteligente de dispositivos Shelly
 * - Temperatura: a cada 30 segundos
 * - Energia: a cada 5 segundos
 * - Status geral: a cada 10 segundos
 */
class PollingService {
  constructor() {
    this.intervals = {
      status: null,
      temperature: null,
      power: null
    };

    this.isRunning = false;
    this.websocketCallback = null;
  }

  /**
   * Define callback para enviar atualizações via WebSocket
   * @param {Function} callback - Função que recebe (event, data)
   */
  setWebSocketCallback(callback) {
    this.websocketCallback = callback;
  }

  /**
   * Inicia o serviço de polling
   */
  start() {
    if (this.isRunning) {
      logger.warn('Polling service já está rodando');
      return;
    }

    logger.info('Iniciando serviço de polling');
    this.isRunning = true;

    // Polling de status a cada 10 segundos
    this.intervals.status = setInterval(() => {
      this.pollAllDevicesStatus();
    }, 10000);

    // Polling de temperatura a cada 30 segundos
    this.intervals.temperature = setInterval(() => {
      this.pollAllDevicesTemperature();
    }, 30000);

    // Polling de energia a cada 5 segundos
    this.intervals.power = setInterval(() => {
      this.pollAllDevicesPower();
    }, 5000);

    // Execução inicial imediata
    setTimeout(() => {
      this.pollAllDevicesStatus();
      this.pollAllDevicesTemperature();
      this.pollAllDevicesPower();
    }, 1000);
  }

  /**
   * Para o serviço de polling
   */
  stop() {
    if (!this.isRunning) {
      return;
    }

    logger.info('Parando serviço de polling');
    this.isRunning = false;

    Object.keys(this.intervals).forEach(key => {
      if (this.intervals[key]) {
        clearInterval(this.intervals[key]);
        this.intervals[key] = null;
      }
    });
  }

  /**
   * Faz polling de status de todos os dispositivos
   */
  async pollAllDevicesStatus() {
    const devices = discoveryService.getDevices();

    if (devices.length === 0) {
      return;
    }

    logger.debug(`Polling status de ${devices.length} dispositivos`);

    const promises = devices.map(device => this.pollDeviceStatus(device));
    await Promise.allSettled(promises);
  }

  /**
   * Faz polling de status de um dispositivo específico
   * @param {Object} device - Dispositivo
   */
  async pollDeviceStatus(device) {
    try {
      const status = await shellyClient.getStatus(device.ip, device.generation);

      cacheService.setStatus(device.id, status);

      // Notifica via WebSocket se houver callback configurado
      if (this.websocketCallback) {
        this.websocketCallback('status', {
          deviceId: device.id,
          deviceName: device.name || device.id || 'Unknown',
          data: status
        });
      }

      // Se o status já tiver temperaturas normalizadas, reutiliza
      this.broadcastTemperatureFromStatus(device, status);

      logger.debug(`Status atualizado: ${device.name} (${device.id})`);
    } catch (error) {
      logger.error(`Erro ao fazer polling de status do dispositivo ${device.name}: ${error.message}`);
    }
  }

  /**
   * Faz polling de temperatura de todos os dispositivos
   */
  async pollAllDevicesTemperature() {
    const devices = discoveryService.getDevices();

    if (devices.length === 0) {
      return;
    }

    logger.debug(`Polling temperatura de ${devices.length} dispositivos`);

    const promises = devices.map(device => this.pollDeviceTemperature(device));
    await Promise.allSettled(promises);
  }

  /**
   * Faz polling de temperatura de um dispositivo específico
   * @param {Object} device - Dispositivo
   */
  async pollDeviceTemperature(device) {
    try {
      const sensors = (device.profile?.temperatureSensors && device.profile.temperatureSensors.length > 0)
        ? device.profile.temperatureSensors
        : [0];

      let readings = await shellyClient.getTemperatureReadings(device.ip, device.generation, sensors);

      if (!readings || readings.length === 0) {
        // fallback para legado
        const tempData = await shellyClient.getTemperature(device.ip, device.generation);
        readings = tempData ? [tempData] : [];
      }

      if (!readings || readings.length === 0) {
        logger.debug(`Nenhuma leitura de temperatura para ${device.name}`);
        return;
      }

      if (this.handleTemperatureReadings(device, readings)) {
        logger.debug(`Temperaturas atualizadas: ${device.name} (${readings.length} sensores)`);
      } else {
        logger.debug(`Nenhuma leitura válida de temperatura para ${device.name}`);
      }
    } catch (error) {
      logger.debug(`Dispositivo ${device.name} não possui sensor de temperatura ou erro: ${error.message}`);
    }
  }

  /**
   * Faz polling de energia de todos os dispositivos
   */
  async pollAllDevicesPower() {
    const devices = discoveryService.getDevices();

    if (devices.length === 0) {
      return;
    }

    logger.debug(`Polling energia de ${devices.length} dispositivos`);

    const promises = devices.map(device => this.pollDevicePower(device));
    await Promise.allSettled(promises);
  }

  /**
   * Faz polling de energia de um dispositivo específico
   * @param {Object} device - Dispositivo
   */
  async pollDevicePower(device) {
    try {
      const meterIndex = (device.profile?.powerMeters && device.profile.powerMeters.length > 0)
        ? device.profile.powerMeters[0]
        : 0;
      const powerData = await shellyClient.getPower(device.ip, device.generation, meterIndex);

      // Valida dados de energia antes de enviar
      const isValidPowerData =
        powerData &&
        typeof powerData === 'object' &&
        !isNaN(powerData.power) &&
        !isNaN(powerData.voltage) &&
        !isNaN(powerData.current) &&
        isFinite(powerData.power) &&
        isFinite(powerData.voltage) &&
        isFinite(powerData.current);

      if (!isValidPowerData) {
        logger.warn(`Dados de energia inválidos ignorados: ${device.name}`, powerData);
        return;
      }

      cacheService.setPower(device.id, powerData);
      influxService.recordPower(device.id, device.name, powerData);

      // Notifica via WebSocket
      if (this.websocketCallback) {
        this.websocketCallback('power', {
          deviceId: device.id,
          deviceName: device.name || device.id || 'Unknown',
          data: powerData
        });
      }

      logger.debug(`Energia atualizada: ${device.name} = ${powerData.power}W`);
    } catch (error) {
      logger.debug(`Dispositivo ${device.name} não possui medidor de energia ou erro: ${error.message}`);
    }
  }

  /**
   * Força polling imediato de um dispositivo específico
   * @param {string} deviceId - ID do dispositivo
   */
  async pollDevice(deviceId) {
    const device = discoveryService.getDevice(deviceId);

    if (!device) {
      throw new Error(`Dispositivo ${deviceId} não encontrado`);
    }

    logger.info(`Polling forçado do dispositivo: ${device.name}`);

    await Promise.all([
      this.pollDeviceStatus(device),
      this.pollDeviceTemperature(device),
      this.pollDevicePower(device)
    ]);
  }

  /**
   * Retorna estatísticas do polling
   * @returns {Object} - Estatísticas
   */
  getStats() {
    return {
      isRunning: this.isRunning,
      intervals: {
        status: this.intervals.status ? '10s' : 'stopped',
        temperature: this.intervals.temperature ? '30s' : 'stopped',
        power: this.intervals.power ? '5s' : 'stopped'
      },
      devices: discoveryService.getDevices().length
    };
  }

  /**
   * Trata um array de leituras e envia para cache/WebSocket/Influx.
   * @param {Object} device
   * @param {Array} readings
   * @returns {boolean}
   */
  handleTemperatureReadings(device, readings = []) {
    const normalized = this.formatTemperaturePayload(readings);

    if (!normalized) {
      return false;
    }

    cacheService.setTemperature(device.id, normalized);

    if (this.websocketCallback) {
      this.websocketCallback('temperature', {
        deviceId: device.id,
        deviceName: device.name || device.id || 'Unknown',
        data: normalized
      });
    }

    normalized.sensors.forEach(reading => {
      influxService.recordTemperature(device.id, device.name, reading);
    });

    return true;
  }

  /**
   * Formata payload padronizado de temperatura.
   * @param {Array} readings
   * @returns {Object|null}
   */
  formatTemperaturePayload(readings = []) {
    if (!Array.isArray(readings) || readings.length === 0) {
      return null;
    }

    const rawSensors = readings
      .map((reading, idx) => {
        const hardwareId = this.extractSensorId(reading);
        return {
          hardwareId,
          fallbackIndex: idx,
          temperature: this.safeNumber(reading.temperature ?? reading.value),
          timestamp: reading.timestamp || new Date().toISOString()
        };
      })
      .filter(reading => reading.temperature !== null);

    if (rawSensors.length === 0) {
      return null;
    }

    const sorted = rawSensors.sort((a, b) => {
      const aKey = typeof a.hardwareId === 'number' ? a.hardwareId : a.fallbackIndex;
      const bKey = typeof b.hardwareId === 'number' ? b.hardwareId : b.fallbackIndex;
      return aKey - bKey;
    });

    const sensors = sorted.map((sensor, index) => ({
      sensor: index,
      hardwareId: sensor.hardwareId,
      temperature: sensor.temperature,
      timestamp: sensor.timestamp
    }));

    return {
      sensors,
      temperature: sensors[0].temperature,
      sensorCount: sensors.length
    };
  }

  /**
   * Usa status normalizado para também atualizar temperaturas.
   */
  broadcastTemperatureFromStatus(device, status) {
    if (!status || !Array.isArray(status.temperature) || status.temperature.length === 0) {
      return;
    }

    const normalized = status.temperature.map((entry, idx) => ({
      sensor: entry.id ?? idx,
      temperature: entry.value ?? entry.temperature,
      timestamp: entry.timestamp || new Date().toISOString()
    }));

    this.handleTemperatureReadings(device, normalized);
  }

  tryParseNumber(value) {
    const parsed = Number(value);
    return Number.isFinite(parsed) ? parsed : null;
  }

  safeNumber(value) {
    if (value === null || value === undefined) {
      return null;
    }
    const parsed = Number(value);
    return Number.isFinite(parsed) ? parsed : null;
  }

  extractSensorId(reading) {
    if (!reading) {
      return null;
    }

    const candidates = [
      reading.hardwareId,
      reading.sensor,
      reading.id,
      reading.channel,
      reading.name
    ];

    for (const candidate of candidates) {
      if (typeof candidate === 'number' && Number.isFinite(candidate)) {
        return candidate;
      }

      if (candidate === null || candidate === undefined) {
        continue;
      }

      const parsed = Number(candidate);
      if (Number.isFinite(parsed)) {
        return parsed;
      }

      const match = String(candidate).match(/(-?\d+(\.\d+)?)/);
      if (match) {
        const derived = Number(match[1]);
        if (Number.isFinite(derived)) {
          return derived;
        }
      }
    }

    return null;
  }
}

module.exports = new PollingService();
