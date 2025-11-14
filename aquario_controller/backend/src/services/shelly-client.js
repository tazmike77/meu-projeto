const axios = require('axios');
const logger = require('../utils/logger');

/**
 * Cliente para comunicação com dispositivos Shelly via HTTP API
 * Suporta Shelly Gen1 (CoIoT) e Gen2 (RPC API)
 */
class ShellyClient {
  constructor() {
    this.timeout = 5000; // 5 segundos de timeout
  }

  /**
   * Valida e sanitiza um valor numérico
   * @param {any} value - Valor a validar
   * @param {number} defaultValue - Valor padrão se inválido
   * @returns {number} - Valor validado
   */
  sanitizeNumber(value, defaultValue = 0) {
    if (value === null || value === undefined) {
      return defaultValue;
    }

    const num = Number(value);

    if (isNaN(num) || !isFinite(num)) {
      logger.warn(`Valor numérico inválido detectado: ${value}, usando ${defaultValue}`);
      return defaultValue;
    }

    return num;
  }

  /**
   * Valida temperatura
   * @param {any} temp - Temperatura a validar
   * @returns {number|null} - Temperatura válida ou null
   */
  validateTemperature(temp) {
    if (temp === null || temp === undefined) {
      return null;
    }

    const num = Number(temp);

    if (isNaN(num) || !isFinite(num)) {
      logger.warn(`Temperatura inválida detectada: ${temp}`);
      return null;
    }

    // Verifica range razoável (-50°C a 150°C)
    if (num < -50 || num > 150) {
      logger.warn(`Temperatura fora do range esperado: ${num}°C`);
      return null;
    }

    return num;
  }

  /**
   * Detecta a geração do dispositivo Shelly
   * @param {string} ip - IP do dispositivo
   * @returns {Promise<string>} - 'gen1' ou 'gen2'
   */
  async detectGeneration(ip) {
    try {
      // Tenta endpoint Gen2 primeiro
      const response = await axios.get(`http://${ip}/rpc/Shelly.GetStatus`, {
        timeout: this.timeout
      });
      return 'gen2';
    } catch (error) {
      // Se falhar, assume Gen1
      return 'gen1';
    }
  }

  /**
   * Obtém informações do dispositivo
   * @param {string} ip - IP do dispositivo
   * @returns {Promise<Object>} - Informações do dispositivo
   */
  async getDeviceInfo(ip) {
    try {
      const generation = await this.detectGeneration(ip);

      if (generation === 'gen2') {
        const response = await axios.get(`http://${ip}/rpc/Shelly.GetDeviceInfo`, {
          timeout: this.timeout
        });
        return {
          generation: 'gen2',
          id: response.data.id,
          model: response.data.model,
          name: response.data.name || response.data.id,
          mac: response.data.mac,
          fw_version: response.data.fw_id,
          ip: ip
        };
      } else {
        const response = await axios.get(`http://${ip}/shelly`, {
          timeout: this.timeout
        });
        return {
          generation: 'gen1',
          id: response.data.mac,
          model: response.data.type,
          name: response.data.name || response.data.hostname,
          mac: response.data.mac,
          fw_version: response.data.fw,
          ip: ip
        };
      }
    } catch (error) {
      logger.error(`Erro ao obter info do dispositivo ${ip}: ${error.message}`);
      throw error;
    }
  }

  /**
   * Obtém status completo do dispositivo
   * @param {string} ip - IP do dispositivo
   * @param {string} generation - Geração do dispositivo
   * @returns {Promise<Object>} - Status completo
   */
  async getStatus(ip, generation) {
    try {
      if (generation === 'gen2') {
        const response = await axios.get(`http://${ip}/rpc/Shelly.GetStatus`, {
          timeout: this.timeout
        });
        return this.normalizeGen2Status(response.data);
      } else {
        const response = await axios.get(`http://${ip}/status`, {
          timeout: this.timeout
        });
        return this.normalizeGen1Status(response.data);
      }
    } catch (error) {
      logger.error(`Erro ao obter status de ${ip}: ${error.message}`);
      throw error;
    }
  }

  /**
   * Controla um relé (ligar/desligar)
   * @param {string} ip - IP do dispositivo
   * @param {string} generation - Geração do dispositivo
   * @param {number} relay - Número do relé (0-based)
   * @param {boolean} state - true para ligar, false para desligar
   * @returns {Promise<Object>} - Resultado da operação
   */
  async setRelay(ip, generation, relay, state) {
    try {
      const command = state ? 'on' : 'off';

      if (generation === 'gen2') {
        const response = await axios.post(`http://${ip}/rpc/Switch.Set`, {
          id: relay,
          on: state
        }, {
          timeout: this.timeout
        });
        return { success: true, state: response.data.was_on };
      } else {
        const response = await axios.get(`http://${ip}/relay/${relay}?turn=${command}`, {
          timeout: this.timeout
        });
        return { success: true, state: response.data.ison };
      }
    } catch (error) {
      logger.error(`Erro ao controlar relé ${relay} de ${ip}: ${error.message}`);
      throw error;
    }
  }

  /**
   * Obtém leitura de temperatura
   * @param {string} ip - IP do dispositivo
   * @param {string} generation - Geração do dispositivo
   * @param {number} sensor - Número do sensor (0-based)
   * @returns {Promise<Object>} - Dados de temperatura
   */
  async getTemperature(ip, generation, sensor = 0) {
    try {
      if (generation === 'gen2') {
        const response = await axios.get(`http://${ip}/rpc/Temperature.GetStatus?id=${sensor}`, {
          timeout: this.timeout
        });

        const validatedTemp = this.validateTemperature(response.data.tC);

        return {
          temperature: validatedTemp,
          unit: 'C',
          sensor: sensor,
          timestamp: new Date().toISOString()
        };
      } else {
        const response = await axios.get(`http://${ip}/status`, {
          timeout: this.timeout
        });
        // Para Gen1, verifica diferentes possíveis fontes de temperatura
        let temp = null;
        if (response.data.tmp && response.data.tmp.tC !== undefined) {
          temp = response.data.tmp.tC;
        } else if (response.data.temperature !== undefined) {
          temp = response.data.temperature;
        } else if (response.data[`tmp${sensor}`]) {
          temp = response.data[`tmp${sensor}`].tC;
        }

        const validatedTemp = this.validateTemperature(temp);

        return {
          temperature: validatedTemp,
          unit: 'C',
          sensor: sensor,
          timestamp: new Date().toISOString()
        };
      }
    } catch (error) {
      logger.debug(`Erro ao obter temperatura de ${ip}: ${error.message}`);
      throw error;
    }
  }

  /**
   * Obtém leituras de múltiplos sensores de temperatura, respeitando perfis configurados.
   * @param {string} ip
   * @param {string} generation
   * @param {number[]} sensors
   * @returns {Promise<Array>}
   */
  async getTemperatureReadings(ip, generation, sensors = [0]) {
    const readings = [];
    const uniqueSensors = Array.from(new Set(sensors));

    for (const sensor of uniqueSensors) {
      try {
        const data = await this.getTemperature(ip, generation, sensor);
        if (data && data.temperature !== null && data.temperature !== undefined) {
          readings.push(data);
        }
      } catch (error) {
        logger.debug(`Sensor de temperatura ${sensor} indisponível para ${ip}: ${error.message}`);
      }
    }

    return readings;
  }

  /**
   * Obtém dados de consumo de energia
   * @param {string} ip - IP do dispositivo
   * @param {string} generation - Geração do dispositivo
   * @param {number} meter - Número do medidor (0-based)
   * @returns {Promise<Object>} - Dados de energia
   */
  async getPower(ip, generation, meter = 0) {
    try {
      if (generation === 'gen2') {
        const response = await axios.get(`http://${ip}/rpc/Switch.GetStatus?id=${meter}`, {
          timeout: this.timeout
        });

        const power = this.sanitizeNumber(response.data.apower, 0);
        const voltage = this.sanitizeNumber(response.data.voltage, 0);
        const current = this.sanitizeNumber(response.data.current, 0);
        const total = this.sanitizeNumber(response.data.aenergy?.total, 0);

        return {
          power: power,
          voltage: voltage,
          current: current,
          total: total,
          meter: meter,
          timestamp: new Date().toISOString()
        };
      } else {
        const response = await axios.get(`http://${ip}/status`, {
          timeout: this.timeout
        });
        const meterData = response.data.meters?.[meter] || response.data;

        const power = this.sanitizeNumber(meterData.power, 0);
        const voltage = this.sanitizeNumber(meterData.voltage, 0);
        const current = this.sanitizeNumber(meterData.current, 0);
        const total = this.sanitizeNumber(meterData.total, 0);

        return {
          power: power,
          voltage: voltage,
          current: current,
          total: total,
          meter: meter,
          timestamp: new Date().toISOString()
        };
      }
    } catch (error) {
      logger.debug(`Erro ao obter dados de energia de ${ip}: ${error.message}`);
      throw error;
    }
  }

  /**
   * Normaliza status Gen2 para formato comum
   */
  normalizeGen2Status(data) {
    const status = {
      relays: [],
      temperature: [],
      power: [],
      cloud: data.cloud?.connected || false,
      wifi: {
        connected: data.wifi?.sta_ip ? true : false,
        ssid: data.wifi?.ssid,
        rssi: this.sanitizeNumber(data.wifi?.rssi, 0)
      },
      uptime: this.sanitizeNumber(data.sys?.uptime, 0)
    };

    // Normaliza switches (relés)
    Object.keys(data).forEach(key => {
      if (key.startsWith('switch:')) {
        const switchData = data[key];
        const powerValue = this.sanitizeNumber(switchData.apower, 0);

        status.relays.push({
          id: switchData.id,
          state: Boolean(switchData.output),
          power: powerValue
        });
      }
      if (key.startsWith('temperature:')) {
        const tempData = data[key];
        const tempValue = this.validateTemperature(tempData.tC);

        // Só adiciona se temperatura for válida
        if (tempValue !== null) {
          status.temperature.push({
            id: tempData.id,
            value: tempValue
          });
        }
      }
    });

    return status;
  }

  /**
   * Normaliza status Gen1 para formato comum
   */
  normalizeGen1Status(data) {
    const status = {
      relays: [],
      temperature: [],
      power: [],
      cloud: data.cloud?.connected || false,
      wifi: {
        connected: data.wifi_sta?.connected || false,
        ssid: data.wifi_sta?.ssid,
        rssi: this.sanitizeNumber(data.wifi_sta?.rssi, 0)
      },
      uptime: this.sanitizeNumber(data.uptime, 0)
    };

    // Normaliza relays
    if (data.relays && Array.isArray(data.relays)) {
      data.relays.forEach((relay, index) => {
        const powerValue = this.sanitizeNumber(relay.power, 0);

        status.relays.push({
          id: index,
          state: Boolean(relay.ison),
          power: powerValue
        });
      });
    }

    // Normaliza temperatura
    if (data.tmp && data.tmp.tC !== undefined) {
      const tempValue = this.validateTemperature(data.tmp.tC);

      // Só adiciona se temperatura for válida
      if (tempValue !== null) {
        status.temperature.push({
          id: 0,
          value: tempValue
        });
      }
    }

    // Normaliza medidores de energia
    if (data.meters && Array.isArray(data.meters)) {
      data.meters.forEach((meter, index) => {
        const powerValue = this.sanitizeNumber(meter.power, 0);
        const totalValue = this.sanitizeNumber(meter.total, 0);

        status.power.push({
          id: index,
          power: powerValue,
          total: totalValue
        });
      });
    }

    return status;
  }
}

module.exports = new ShellyClient();
