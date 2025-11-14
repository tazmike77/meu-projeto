const logger = require('../utils/logger');
const discoveryService = require('../services/discovery');
const shellyClient = require('../services/shelly-client');
const cacheService = require('../services/cache');
const pollingService = require('../services/polling');

/**
 * Controller para operações com dispositivos Shelly
 */
class DevicesController {
  /**
   * GET /api/devices
   * Lista todos os dispositivos Shelly descobertos
   */
  async listDevices(req, res) {
    try {
      const devices = discoveryService.getDevices();

      res.json({
        success: true,
        count: devices.length,
        devices: devices.map(device => ({
          id: device.id,
          name: device.name,
          model: device.model,
          ip: device.ip,
          mac: device.mac,
          generation: device.generation,
          fw_version: device.fw_version,
          lastSeen: device.lastSeen,
          discovered: device.discovered,
          profile: device.profile || null
        }))
      });
    } catch (error) {
      logger.error(`Erro ao listar dispositivos: ${error.message}`);
      res.status(500).json({
        success: false,
        error: 'Erro ao listar dispositivos',
        message: error.message
      });
    }
  }

  /**
   * GET /api/devices/:id
   * Obtém informações detalhadas de um dispositivo
   */
  async getDevice(req, res) {
    try {
      const { id } = req.params;
      const device = discoveryService.getDevice(id);

      if (!device) {
        return res.status(404).json({
          success: false,
          error: 'Dispositivo não encontrado'
        });
      }

      res.json({
        success: true,
        device
      });
    } catch (error) {
      logger.error(`Erro ao obter dispositivo: ${error.message}`);
      res.status(500).json({
        success: false,
        error: 'Erro ao obter dispositivo',
        message: error.message
      });
    }
  }

  /**
   * GET /api/devices/:id/status
   * Obtém status completo do dispositivo
   */
  async getDeviceStatus(req, res) {
    try {
      const { id } = req.params;
      const device = discoveryService.getDevice(id);

      if (!device) {
        return res.status(404).json({
          success: false,
          error: 'Dispositivo não encontrado'
        });
      }

      // Verifica se tem cache recente (< 10s)
      let status = cacheService.getStatus(device.id);

      if (!status) {
        // Se não tem cache, busca do dispositivo
        logger.info(`Buscando status do dispositivo ${device.name} (sem cache)`);
        status = await shellyClient.getStatus(device.ip, device.generation);
        cacheService.setStatus(device.id, status);
      }

      res.json({
        success: true,
        deviceId: device.id,
        deviceName: device.name,
        status
      });
    } catch (error) {
      logger.error(`Erro ao obter status: ${error.message}`);
      res.status(500).json({
        success: false,
        error: 'Erro ao obter status do dispositivo',
        message: error.message
      });
    }
  }

  /**
   * POST /api/devices/:id/relay/:relay/on
   * Liga um relé
   */
  async turnRelayOn(req, res) {
    try {
      const { id, relay } = req.params;
      const device = discoveryService.getDevice(id);

      if (!device) {
        return res.status(404).json({
          success: false,
          error: 'Dispositivo não encontrado'
        });
      }

      const relayIndex = parseInt(relay, 10);

      logger.info(`Ligando relé ${relayIndex} do dispositivo ${device.name}`);

      const result = await shellyClient.setRelay(
        device.ip,
        device.generation,
        relayIndex,
        true
      );

      // Força polling imediato para atualizar status
      setTimeout(() => pollingService.pollDevice(device.id), 500);

      res.json({
        success: true,
        deviceId: device.id,
        deviceName: device.name,
        relay: relayIndex,
        state: 'on',
        result
      });
    } catch (error) {
      logger.error(`Erro ao ligar relé: ${error.message}`);
      res.status(500).json({
        success: false,
        error: 'Erro ao ligar relé',
        message: error.message
      });
    }
  }

  /**
   * POST /api/devices/:id/relay/:relay/off
   * Desliga um relé
   */
  async turnRelayOff(req, res) {
    try {
      const { id, relay } = req.params;
      const device = discoveryService.getDevice(id);

      if (!device) {
        return res.status(404).json({
          success: false,
          error: 'Dispositivo não encontrado'
        });
      }

      const relayIndex = parseInt(relay, 10);

      logger.info(`Desligando relé ${relayIndex} do dispositivo ${device.name}`);

      const result = await shellyClient.setRelay(
        device.ip,
        device.generation,
        relayIndex,
        false
      );

      // Força polling imediato para atualizar status
      setTimeout(() => pollingService.pollDevice(device.id), 500);

      res.json({
        success: true,
        deviceId: device.id,
        deviceName: device.name,
        relay: relayIndex,
        state: 'off',
        result
      });
    } catch (error) {
      logger.error(`Erro ao desligar relé: ${error.message}`);
      res.status(500).json({
        success: false,
        error: 'Erro ao desligar relé',
        message: error.message
      });
    }
  }

  /**
   * POST /api/devices/:id/relay/:relay/toggle
   * Alterna estado de um relé
   */
  async toggleRelay(req, res) {
    try {
      const { id, relay } = req.params;
      const device = discoveryService.getDevice(id);

      if (!device) {
        return res.status(404).json({
          success: false,
          error: 'Dispositivo não encontrado'
        });
      }

      const relayIndex = parseInt(relay, 10);

      // Obtém status atual
      const status = await shellyClient.getStatus(device.ip, device.generation);
      const currentState = status.relays?.[relayIndex]?.state || false;
      const newState = !currentState;

      logger.info(`Alternando relé ${relayIndex} do dispositivo ${device.name}: ${currentState} -> ${newState}`);

      const result = await shellyClient.setRelay(
        device.ip,
        device.generation,
        relayIndex,
        newState
      );

      // Força polling imediato
      setTimeout(() => pollingService.pollDevice(device.id), 500);

      res.json({
        success: true,
        deviceId: device.id,
        deviceName: device.name,
        relay: relayIndex,
        previousState: currentState ? 'on' : 'off',
        newState: newState ? 'on' : 'off',
        result
      });
    } catch (error) {
      logger.error(`Erro ao alternar relé: ${error.message}`);
      res.status(500).json({
        success: false,
        error: 'Erro ao alternar relé',
        message: error.message
      });
    }
  }

  /**
   * GET /api/devices/:id/temperature
   * Obtém leitura de temperatura
   */
  async getTemperature(req, res) {
    try {
      const { id } = req.params;
      const { sensor = 0 } = req.query;
      const device = discoveryService.getDevice(id);

      if (!device) {
        return res.status(404).json({
          success: false,
          error: 'Dispositivo não encontrado'
        });
      }

      // Verifica cache primeiro (< 30s)
      let tempData = cacheService.getTemperature(device.id);

      if (!tempData) {
        logger.info(`Buscando temperatura do dispositivo ${device.name} (sem cache)`);
        const sensors = device.profile?.temperatureSensors?.length
          ? device.profile.temperatureSensors
          : [parseInt(sensor, 10)];
        const readings = await shellyClient.getTemperatureReadings(device.ip, device.generation, sensors);
        tempData = {
          sensors: readings,
          temperature: readings[0]?.temperature ?? null,
          sensorCount: readings.length
        };
        cacheService.setTemperature(device.id, tempData);
      }

      res.json({
        success: true,
        deviceId: device.id,
        deviceName: device.name,
        temperature: tempData.temperature ?? null,
        sensors: tempData.sensors || [],
        sensorCount: tempData.sensorCount ?? tempData.sensors?.length ?? 0,
        timestamp: tempData.timestamp
      });
    } catch (error) {
      logger.error(`Erro ao obter temperatura: ${error.message}`);
      res.status(500).json({
        success: false,
        error: 'Erro ao obter temperatura',
        message: error.message
      });
    }
  }

  /**
   * GET /api/devices/:id/temperature/history
   * Obtém histórico de temperatura
   */
  async getTemperatureHistory(req, res) {
    try {
      const { id } = req.params;
      const { limit = 50 } = req.query;
      const device = discoveryService.getDevice(id);

      if (!device) {
        return res.status(404).json({
          success: false,
          error: 'Dispositivo não encontrado'
        });
      }

      const history = cacheService.getHistory(device.id, 'temperature', parseInt(limit, 10));

      res.json({
        success: true,
        deviceId: device.id,
        deviceName: device.name,
        count: history.length,
        history
      });
    } catch (error) {
      logger.error(`Erro ao obter histórico de temperatura: ${error.message}`);
      res.status(500).json({
        success: false,
        error: 'Erro ao obter histórico de temperatura',
        message: error.message
      });
    }
  }

  /**
   * GET /api/devices/:id/power
   * Obtém consumo de energia
   */
  async getPower(req, res) {
    try {
      const { id } = req.params;
      const { meter = 0 } = req.query;
      const device = discoveryService.getDevice(id);

      if (!device) {
        return res.status(404).json({
          success: false,
          error: 'Dispositivo não encontrado'
        });
      }

      // Verifica cache primeiro (< 5s)
      let powerData = cacheService.getPower(device.id);

      if (!powerData) {
        // Se não tem cache, busca do dispositivo
        logger.info(`Buscando dados de energia do dispositivo ${device.name} (sem cache)`);
        powerData = await shellyClient.getPower(device.ip, device.generation, parseInt(meter, 10));
        cacheService.setPower(device.id, powerData);
      }

      res.json({
        success: true,
        deviceId: device.id,
        deviceName: device.name,
        ...powerData
      });
    } catch (error) {
      logger.error(`Erro ao obter dados de energia: ${error.message}`);
      res.status(500).json({
        success: false,
        error: 'Erro ao obter dados de energia',
        message: error.message
      });
    }
  }

  /**
   * GET /api/devices/:id/power/history
   * Obtém histórico de consumo de energia
   */
  async getPowerHistory(req, res) {
    try {
      const { id } = req.params;
      const { limit = 50 } = req.query;
      const device = discoveryService.getDevice(id);

      if (!device) {
        return res.status(404).json({
          success: false,
          error: 'Dispositivo não encontrado'
        });
      }

      const history = cacheService.getHistory(device.id, 'power', parseInt(limit, 10));

      res.json({
        success: true,
        deviceId: device.id,
        deviceName: device.name,
        count: history.length,
        history
      });
    } catch (error) {
      logger.error(`Erro ao obter histórico de energia: ${error.message}`);
      res.status(500).json({
        success: false,
        error: 'Erro ao obter histórico de energia',
        message: error.message
      });
    }
  }

  /**
   * POST /api/devices/:id/relay
   * Controla relé com formato simplificado (body: {turn: "on"|"off"})
   */
  async controlRelay(req, res) {
    try {
      const { id } = req.params;
      const { turn } = req.body;
      const relay = 0; // Por padrão, controla o primeiro relé

      const device = discoveryService.getDevice(id);

      if (!device) {
        return res.status(404).json({
          success: false,
          error: 'Dispositivo não encontrado'
        });
      }

      if (!turn || (turn !== 'on' && turn !== 'off')) {
        return res.status(400).json({
          success: false,
          error: 'Parâmetro "turn" inválido. Use "on" ou "off"'
        });
      }

      const state = turn === 'on';
      logger.info(`${turn === 'on' ? 'Ligando' : 'Desligando'} relé do dispositivo ${device.name}`);

      const result = await shellyClient.setRelay(
        device.ip,
        device.generation,
        relay,
        state
      );

      // Força polling imediato para atualizar status
      setTimeout(() => pollingService.pollDevice(device.id), 500);

      res.json({
        success: true,
        deviceId: device.id,
        deviceName: device.name,
        relay: relay,
        state: turn,
        result
      });
    } catch (error) {
      logger.error(`Erro ao controlar relé: ${error.message}`);
      res.status(500).json({
        success: false,
        error: 'Erro ao controlar relé',
        message: error.message
      });
    }
  }

  /**
   * POST /api/devices/discover
   * Força nova descoberta de dispositivos
   */
  async forceDiscovery(req, res) {
    try {
      logger.info('Forçando nova descoberta de dispositivos');

      // Executa scan em background
      discoveryService.scanNetwork().catch(err => {
        logger.error(`Erro no scan forçado: ${err.message}`);
      });

      res.json({
        success: true,
        message: 'Descoberta de dispositivos iniciada'
      });
    } catch (error) {
      logger.error(`Erro ao forçar descoberta: ${error.message}`);
      res.status(500).json({
        success: false,
        error: 'Erro ao forçar descoberta',
        message: error.message
      });
    }
  }

  /**
   * GET /api/power
   * Retorna resumo de potência para todos os dispositivos
   */
  async getPowerOverview(req, res) {
    try {
      const devices = discoveryService.getDevices();
      const details = devices.map(device => {
        const powerData = cacheService.getPower(device.id);
        return {
          deviceId: device.id,
          deviceName: device.name,
          power: powerData?.power ?? null,
          voltage: powerData?.voltage ?? null,
          current: powerData?.current ?? null,
          total: powerData?.total ?? null,
          timestamp: powerData?.timestamp ?? null
        };
      });

      const valid = details.filter(item => item.power !== null && item.power !== undefined);
      const totals = valid.reduce((acc, item) => {
        acc.power += item.power || 0;
        acc.current += item.current || 0;
        acc.voltage += item.voltage || 0;
        acc.devices += 1;
        return acc;
      }, { power: 0, current: 0, voltage: 0, devices: 0 });

      res.json({
        success: true,
        totalDevices: devices.length,
        sampledDevices: totals.devices,
        totalPower: Number(totals.power.toFixed(2)),
        totalCurrent: Number(totals.current.toFixed(2)),
        averageVoltage: totals.devices ? Number((totals.voltage / totals.devices).toFixed(2)) : null,
        devices: details
      });
    } catch (error) {
      logger.error(`Erro ao agregar dados de potência: ${error.message}`);
      res.status(500).json({
        success: false,
        error: 'Erro ao calcular resumo de potência',
        message: error.message
      });
    }
  }

  /**
   * GET /api/temperature
   * Retorna resumo de temperatura para todos os dispositivos
   */
  async getTemperatureOverview(req, res) {
    try {
      const devices = discoveryService.getDevices();
      const details = devices.map(device => {
        const temperatureData = cacheService.getTemperature(device.id);
        return {
          deviceId: device.id,
          deviceName: device.name,
          temperature: temperatureData?.temperature ?? null,
          sensors: temperatureData?.sensors ?? [],
          timestamp: temperatureData?.timestamp ?? null
        };
      });

      res.json({
        success: true,
        totalDevices: devices.length,
        devices: details
      });
    } catch (error) {
      logger.error(`Erro ao agregar dados de temperatura: ${error.message}`);
      res.status(500).json({
        success: false,
        error: 'Erro ao calcular resumo de temperatura',
        message: error.message
      });
    }
  }

  /**
   * GET /api/relay/:id
   * End-point legado compatível com o frontend antigo
   */
  async getRelayLegacy(req, res) {
    try {
      const { id } = req.params;
      const device = discoveryService.getDevice(id);

      if (!device) {
        return res.status(404).json({
          success: false,
          error: 'Dispositivo não encontrado'
        });
      }

      let status = cacheService.getStatus(device.id);
      if (!status) {
        status = await shellyClient.getStatus(device.ip, device.generation);
        cacheService.setStatus(device.id, status);
      }

      const relay = status?.relays?.[0] || {};

      res.json({
        success: true,
        deviceId: device.id,
        relay: relay.id ?? 0,
        state: relay.state ?? relay.ison ?? false
      });
    } catch (error) {
      logger.error(`Erro ao obter estado do relé legado: ${error.message}`);
      res.status(500).json({
        success: false,
        error: 'Erro ao obter estado do relé',
        message: error.message
      });
    }
  }

  /**
   * POST /api/relay/:id
   * Alterna relé principal (compatibilidade com UI antiga)
   */
  async legacyToggleRelay(req, res) {
    try {
      const { id } = req.params;
      const { state } = req.body;
      const nextState = Boolean(state);

      const device = discoveryService.getDevice(id);

      if (!device) {
        return res.status(404).json({
          success: false,
          error: 'Dispositivo não encontrado'
        });
      }

      const result = await shellyClient.setRelay(device.ip, device.generation, 0, nextState);

      setTimeout(() => pollingService.pollDevice(device.id), 500);

      res.json({
        success: true,
        deviceId: device.id,
        state: nextState ? 'on' : 'off',
        result
      });
    } catch (error) {
      logger.error(`Erro no endpoint legado de relé: ${error.message}`);
      res.status(500).json({
        success: false,
        error: 'Erro ao controlar relé legado',
        message: error.message
      });
    }
  }

  /**
   * GET /api/devices/:id/overview
   * Retorna um snapshot unificado do dispositivo com status/power/temperature
   */
  async getDeviceOverview(req, res) {
    try {
      const { id } = req.params;
      const device = discoveryService.getDevice(id);

      if (!device) {
        return res.status(404).json({
          success: false,
          error: 'Dispositivo não encontrado'
        });
      }

      let status = cacheService.getStatus(device.id);
      if (!status) {
        status = await shellyClient.getStatus(device.ip, device.generation);
        cacheService.setStatus(device.id, status);
      }

      let power = cacheService.getPower(device.id);
      if (!power) {
        power = await shellyClient.getPower(device.ip, device.generation, 0);
        cacheService.setPower(device.id, power);
      }

      let temperature = cacheService.getTemperature(device.id);
      if (!temperature) {
        const sensors = device.profile?.temperatureSensors || [0];
        const readings = await shellyClient.getTemperatureReadings(device.ip, device.generation, sensors);
        temperature = {
          sensors: readings,
          temperature: readings[0]?.temperature ?? null
        };
        cacheService.setTemperature(device.id, temperature);
      }

      res.json({
        success: true,
        device: {
          id: device.id,
          name: device.name,
          profile: device.profile || null
        },
        power,
        temperature,
        status
      });
    } catch (error) {
      logger.error(`Erro ao obter overview: ${error.message}`);
      res.status(500).json({
        success: false,
        error: 'Erro ao obter overview do dispositivo',
        message: error.message
      });
    }
  }
}

module.exports = new DevicesController();
