const WebSocket = require('ws');
const logger = require('../utils/logger');
const wsMonitor = require('../utils/websocket-monitor');

/**
 * Serviço WebSocket para push de atualizações em tempo real
 */
class WebSocketService {
  constructor() {
    this.wss = null;
    this.clients = new Set();
  }

  /**
   * Inicializa o servidor WebSocket
   * @param {Object} server - Servidor HTTP
   */
  initialize(server) {
    this.wss = new WebSocket.Server({
      server,
      path: '/ws'
    });

    this.wss.on('connection', (ws, req) => {
      const clientIp = req.socket.remoteAddress;
      logger.info(`Cliente WebSocket conectado: ${clientIp}`);

      this.clients.add(ws);

      // Envia mensagem de boas-vindas
      this.sendToClient(ws, 'connected', {
        message: 'Conectado ao servidor Shelly Backend',
        timestamp: new Date().toISOString()
      });

      // Handler de mensagens recebidas
      ws.on('message', (message) => {
        this.handleClientMessage(ws, message);
      });

      // Handler de desconexão
      ws.on('close', () => {
        logger.info(`Cliente WebSocket desconectado: ${clientIp}`);
        this.clients.delete(ws);
      });

      // Handler de erros
      ws.on('error', (error) => {
        logger.error(`Erro no cliente WebSocket ${clientIp}: ${error.message}`);
        this.clients.delete(ws);
      });

      // Ping/Pong para manter conexão ativa
      ws.isAlive = true;
      ws.on('pong', () => {
        ws.isAlive = true;
      });
    });

    // Ping interval para detectar conexões mortas
    this.pingInterval = setInterval(() => {
      this.wss.clients.forEach((ws) => {
        if (ws.isAlive === false) {
          logger.debug('Cliente WebSocket não respondeu ao ping, terminando conexão');
          return ws.terminate();
        }

        ws.isAlive = false;
        ws.ping();
      });
    }, 30000); // A cada 30 segundos

    logger.info('Servidor WebSocket iniciado em /ws');
  }

  /**
   * Processa mensagens recebidas dos clientes
   * @param {WebSocket} ws - Cliente WebSocket
   * @param {string} message - Mensagem recebida
   */
  handleClientMessage(ws, message) {
    try {
      const data = JSON.parse(message);

      logger.debug(`Mensagem recebida do cliente: ${data.type}`);

      switch (data.type) {
        case 'ping':
          this.sendToClient(ws, 'pong', {
            timestamp: new Date().toISOString()
          });
          break;

        case 'subscribe':
          // Implementar lógica de subscrição por dispositivo
          ws.subscribedDevices = data.devices || [];
          this.sendToClient(ws, 'subscribed', {
            devices: ws.subscribedDevices
          });
          break;

        case 'unsubscribe':
          ws.subscribedDevices = [];
          this.sendToClient(ws, 'unsubscribed', {});
          break;

        default:
          logger.warn(`Tipo de mensagem desconhecido: ${data.type}`);
      }
    } catch (error) {
      logger.error(`Erro ao processar mensagem do cliente: ${error.message}`);
    }
  }

  /**
   * Envia mensagem para um cliente específico
   * @param {WebSocket} ws - Cliente WebSocket
   * @param {string} event - Nome do evento
   * @param {Object} data - Dados a enviar
   */
  sendToClient(ws, event, data) {
    if (ws.readyState === WebSocket.OPEN) {
      try {
        ws.send(JSON.stringify({
          event,
          data,
          timestamp: new Date().toISOString()
        }));
      } catch (error) {
        logger.error(`Erro ao enviar mensagem para cliente: ${error.message}`);
      }
    }
  }

  /**
   * Valida dados antes de broadcast
   * @param {Object} data - Dados a validar
   * @returns {boolean} - true se válido
   */
  validateBroadcastData(data) {
    if (!data || typeof data !== 'object') {
      logger.warn('Dados de broadcast inválidos: não é objeto');
      return false;
    }

    // Verifica se tem campos obrigatórios
    if (!data.deviceId || !data.deviceName) {
      logger.warn('Dados de broadcast sem deviceId ou deviceName');
      return false;
    }

    // Se tiver dados de temperatura, valida
    if (data.temperature !== undefined) {
      const tempPayload = data.temperature;
      if (Array.isArray(tempPayload.sensors)) {
        const invalid = tempPayload.sensors.some(reading => {
          if (reading.temperature === null || reading.temperature === undefined) {
            return false;
          }
          return isNaN(reading.temperature) || !isFinite(reading.temperature);
        });
        if (invalid) {
          logger.warn('Temperatura inválida em broadcast (sensor array)');
          return false;
        }
      } else if (tempPayload.temperature !== null &&
        tempPayload.temperature !== undefined &&
        (isNaN(tempPayload.temperature) || !isFinite(tempPayload.temperature))) {
        logger.warn(`Temperatura inválida em broadcast: ${tempPayload.temperature}`);
        return false;
      }
    }

    // Se tiver dados de energia, valida
    if (data.power !== undefined) {
      const power = data.power;
      if (isNaN(power.power) || !isFinite(power.power) ||
          isNaN(power.voltage) || !isFinite(power.voltage) ||
          isNaN(power.current) || !isFinite(power.current)) {
        logger.warn(`Dados de energia inválidos em broadcast`, power);
        return false;
      }
    }

    return true;
  }

  /**
   * Broadcast para todos os clientes conectados
   * @param {string} event - Nome do evento
   * @param {Object} data - Dados a enviar
   */
  broadcast(event, data) {
    // Valida dados antes de fazer broadcast
    const isValid = this.validateBroadcastData(data);

    if (!isValid) {
      logger.warn(`Broadcast cancelado devido a dados inválidos: ${event}`);
      wsMonitor.logEvent(event, data, false);
      return;
    }

    let message;
    try {
      message = JSON.stringify({
        event,
        data,
        timestamp: new Date().toISOString()
      });
    } catch (error) {
      logger.error(`Erro ao serializar mensagem de broadcast: ${error.message}`);
      wsMonitor.logEvent(event, data, false);
      return;
    }

    let sentCount = 0;

    this.clients.forEach((ws) => {
      if (ws.readyState === WebSocket.OPEN) {
        // Verifica se o cliente está subscrito neste dispositivo
        if (ws.subscribedDevices && ws.subscribedDevices.length > 0) {
          if (data.deviceId && !ws.subscribedDevices.includes(data.deviceId)) {
            return; // Cliente não está subscrito neste dispositivo
          }
        }

        try {
          ws.send(message);
          sentCount++;
        } catch (error) {
          logger.error(`Erro ao enviar broadcast para cliente: ${error.message}`);
        }
      }
    });

    logger.debug(`Broadcast enviado: ${event} (${sentCount} clientes)`);
    wsMonitor.logEvent(event, data, true);
  }

  /**
   * Envia atualização de status de dispositivo
   * @param {string} deviceId - ID do dispositivo
   * @param {string} deviceName - Nome do dispositivo
   * @param {Object} status - Status do dispositivo
   */
  sendDeviceStatus(deviceId, deviceName, status) {
    this.broadcast('status', {
      deviceId,
      deviceName,
      status
    });
  }

  /**
   * Envia atualização de temperatura
   * @param {string} deviceId - ID do dispositivo
   * @param {string} deviceName - Nome do dispositivo
   * @param {Object} temperature - Dados de temperatura
   */
  sendTemperature(deviceId, deviceName, temperature) {
    this.broadcast('temperature', {
      deviceId,
      deviceName,
      temperature
    });
  }

  /**
   * Envia atualização de energia
   * @param {string} deviceId - ID do dispositivo
   * @param {string} deviceName - Nome do dispositivo
   * @param {Object} power - Dados de energia
   */
  sendPower(deviceId, deviceName, power) {
    this.broadcast('power', {
      deviceId,
      deviceName,
      power
    });
  }

  /**
   * Envia notificação de novo dispositivo descoberto
   * @param {Object} device - Dispositivo descoberto
   */
  sendDeviceDiscovered(device) {
    this.broadcast('device_discovered', {
      device
    });
  }

  /**
   * Envia notificação de dispositivo desconectado
   * @param {string} deviceId - ID do dispositivo
   */
  sendDeviceDisconnected(deviceId) {
    this.broadcast('device_disconnected', {
      deviceId
    });
  }

  /**
   * Retorna número de clientes conectados
   * @returns {number}
   */
  getClientCount() {
    return this.clients.size;
  }

  /**
   * Para o servidor WebSocket
   */
  close() {
    if (this.pingInterval) {
      clearInterval(this.pingInterval);
    }

    if (this.wss) {
      this.wss.clients.forEach((ws) => {
        ws.close();
      });
      this.wss.close();
      logger.info('Servidor WebSocket fechado');
    }
  }
}

module.exports = new WebSocketService();
