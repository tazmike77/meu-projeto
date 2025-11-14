const axios = require('axios');
const logger = require('../utils/logger');

/**
 * Serviço simples para escrita no InfluxDB v2 via HTTP API.
 * O serviço é opcional e só é ativado quando todas as variáveis necessárias estão presentes.
 */
class InfluxService {
  constructor() {
    this.enabled = false;
    this.baseUrl = null;
    this.token = null;
    this.org = null;
    this.bucket = null;
  }

  initialize() {
    this.baseUrl = (process.env.INFLUX_URL || '').replace(/\/$/, '');
    this.token = process.env.INFLUX_TOKEN;
    this.org = process.env.INFLUX_ORG;
    this.bucket = process.env.INFLUX_BUCKET;

    if (this.baseUrl && this.token && this.org && this.bucket) {
      this.enabled = true;
      logger.info(`Serviço InfluxDB activado (${this.baseUrl}, bucket ${this.bucket})`);
    } else {
      this.enabled = false;
      logger.warn('Serviço InfluxDB desactivado - verifique INFLUX_URL/INFLUX_TOKEN/INFLUX_ORG/INFLUX_BUCKET');
    }
  }

  isEnabled() {
    return this.enabled;
  }

  async writePoint(measurement, tags = {}, fields = {}, timestamp = new Date()) {
    if (!this.enabled) {
      return;
    }

    try {
      const line = this.buildLineProtocol(measurement, tags, fields, timestamp);
      await axios.post(
        `${this.baseUrl}/api/v2/write?org=${encodeURIComponent(this.org)}&bucket=${encodeURIComponent(this.bucket)}&precision=s`,
        line,
        {
          headers: {
            Authorization: `Token ${this.token}`,
            'Content-Type': 'text/plain; charset=utf-8'
          },
          timeout: 4000
        }
      );
    } catch (error) {
      logger.debug(`Falha ao escrever no InfluxDB (${measurement}): ${error.message}`);
    }
  }

  buildLineProtocol(measurement, tags, fields, timestamp) {
    const tagString = Object.entries(tags || {})
      .filter(([_, value]) => value !== undefined && value !== null && value !== '')
      .map(([key, value]) => `${this.escape(key)}=${this.escape(value)}`)
      .join(',');

    const fieldString = Object.entries(fields || {})
      .filter(([_, value]) => value !== undefined && value !== null && value !== '')
      .map(([key, value]) => `${this.escape(key)}=${this.formatFieldValue(value)}`)
      .join(',');

    const ts = Math.floor(new Date(timestamp).getTime() / 1000);
    return `${measurement}${tagString ? ',' + tagString : ''} ${fieldString} ${ts}`;
  }

  escape(value) {
    return String(value).replace(/ /g, '\\ ').replace(/,/g, '\\,').replace(/=/g, '\\=');
  }

  formatFieldValue(value) {
    if (typeof value === 'number') {
      return Number.isInteger(value) ? `${value}i` : value;
    }
    if (typeof value === 'boolean') {
      return value ? 'true' : 'false';
    }
    return `"${String(value).replace(/"/g, '\\"')}"`;
  }

  async recordPower(deviceId, deviceName, powerData) {
    if (!this.enabled || !powerData) {
      return;
    }

    await this.writePoint(
      'power',
      {
        deviceId,
        deviceName
      },
      {
        power: powerData.power,
        voltage: powerData.voltage,
        current: powerData.current,
        total: powerData.total
      },
      powerData.timestamp
    );
  }

  async recordTemperature(deviceId, deviceName, reading) {
    if (!this.enabled || !reading) {
      return;
    }

    await this.writePoint(
      'temperature',
      {
        deviceId,
        deviceName,
        sensor: reading.hardwareId ?? reading.sensor
      },
      {
        temperature: reading.temperature
      },
      reading.timestamp
    );
  }
}

module.exports = new InfluxService();
