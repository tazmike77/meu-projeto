const { Bonjour } = require('bonjour-service');
const axios = require('axios');
const logger = require('../utils/logger');
const shellyClient = require('./shelly-client');
const deviceProfiles = require('../config/deviceProfiles');

/**
 * Serviço de descoberta de dispositivos Shelly na rede
 * Utiliza mDNS e scan de rede para encontrar dispositivos
 */
class DiscoveryService {
  constructor() {
    this.devices = new Map();
    this.networkPrefix = process.env.NETWORK_PREFIX || '10.1.100';
    this.fixedDevices = process.env.SHELLY_DEVICES
      ? process.env.SHELLY_DEVICES.split(',').map(ip => ip.trim()).filter(Boolean)
      : [];
    this.scanInterval = null;
    this.mdnsService = null;
    this.deviceFailures = new Map();
    this.failureCooldownMs = parseInt(process.env.DEVICE_FAILURE_COOLDOWN_MS, 10) || (5 * 60 * 1000);
    this.scanMetrics = {
      lastRunMs: 0,
      lastRunAt: null,
      addressesScanned: 0
    };
  }

  /**
   * Inicia o serviço de descoberta
   */
  start() {
    logger.info('Iniciando serviço de descoberta de dispositivos Shelly');

    // Verifica dispositivos fixos primeiro
    if (this.fixedDevices.length > 0) {
      logger.info(`Verificando ${this.fixedDevices.length} dispositivos fixos: ${this.fixedDevices.join(', ')}`);
      this.checkFixedDevices();
    }

    // Inicia descoberta mDNS
    this.startMdnsDiscovery();

    // Inicia scan de rede inicial apenas se não há dispositivos fixos
    if (this.fixedDevices.length === 0) {
      this.scanNetwork();
    }

    // Agenda verificação periódica
    this.scanInterval = setInterval(() => {
      if (this.fixedDevices.length > 0) {
        // Se há dispositivos fixos, apenas verifica eles
        this.checkFixedDevices();
      } else {
        // Caso contrário, faz scan completo da rede
        this.scanNetwork();
      }
    }, 5 * 60 * 1000);
  }

  /**
   * Para o serviço de descoberta
   */
  stop() {
    logger.info('Parando serviço de descoberta');

    if (this.scanInterval) {
      clearInterval(this.scanInterval);
    }

    if (this.mdnsService) {
      this.mdnsService.destroy();
    }
  }

  /**
   * Descoberta via mDNS (Bonjour/Zeroconf)
   * Dispositivos Shelly anunciam-se como _http._tcp
   */
  startMdnsDiscovery() {
    try {
      const bonjour = new Bonjour();

      // Procura por serviços HTTP (Shelly usa isso)
      this.mdnsService = bonjour.find({ type: 'http' }, (service) => {
        // Filtra apenas dispositivos Shelly
        if (service.name && service.name.toLowerCase().includes('shelly')) {
          const ip = service.addresses?.[0] || service.host;
          if (ip) {
            logger.info(`Dispositivo Shelly descoberto via mDNS: ${service.name} (${ip})`);
            this.addDevice(ip);
          }
        }
      });

      logger.info('Descoberta mDNS iniciada');
    } catch (error) {
      logger.error(`Erro ao iniciar descoberta mDNS: ${error.message}`);
    }
  }

  /**
   * Verifica dispositivos com IPs fixos configurados
   */
  async checkFixedDevices() {
    logger.info(`Verificando ${this.fixedDevices.length} dispositivos fixos`);

    const promises = this.fixedDevices.map(ip => this.checkDevice(ip));
    await Promise.allSettled(promises);

    logger.info(`Verificação de dispositivos fixos completa. ${this.devices.size} dispositivos ativos`);
  }

  /**
   * Scan da rede para encontrar dispositivos Shelly
   * Usa o prefixo de rede configurado (ex: 10.1.100.0/24)
   */
  async scanNetwork() {
    const scanStart = Date.now();
    let scanned = 0;
    logger.info(`Iniciando scan de rede ${this.networkPrefix}.0/24`);

    const promises = [];

    // Scan de 1 a 254
    for (let i = 1; i <= 254; i++) {
      const ip = `${this.networkPrefix}.${i}`;
      promises.push(this.checkDevice(ip));
      scanned++;

      // Limita a 20 requisições simultâneas para não sobrecarregar
      if (promises.length >= 20) {
        await Promise.allSettled(promises);
        promises.length = 0;
      }
    }

    // Processa requisições restantes
    if (promises.length > 0) {
      await Promise.allSettled(promises);
    }

    this.scanMetrics = {
      lastRunMs: Date.now() - scanStart,
      lastRunAt: new Date(),
      addressesScanned: scanned
    };

    logger.info(`Scan de rede completo. ${this.devices.size} dispositivos encontrados em ${this.scanMetrics.lastRunMs}ms`);
  }

  /**
   * Verifica se um IP específico é um dispositivo Shelly
   * @param {string} ip - IP a verificar
   */
  async checkDevice(ip) {
    const failureInfo = this.deviceFailures.get(ip);
    if (failureInfo) {
      const elapsed = Date.now() - failureInfo.lastAttempt;
      if (elapsed < this.failureCooldownMs) {
        logger.debug(`Ignorando ${ip} (cooldown ${Math.round((this.failureCooldownMs - elapsed) / 1000)}s)`);
        return false;
      }
    }

    try {
      // Tenta acessar endpoint comum de Shelly
      const response = await axios.get(`http://${ip}/shelly`, {
        timeout: 2000,
        validateStatus: () => true // Aceita qualquer status
      });

      if (response.status === 200 && response.data) {
        logger.info(`Dispositivo Shelly encontrado: ${ip}`);
        this.deviceFailures.delete(ip);
        await this.addDevice(ip);
        return true;
      }
    } catch (error) {
      this.deviceFailures.set(ip, { lastAttempt: Date.now(), error: error.message });
    }

    return false;
  }

  /**
   * Adiciona um dispositivo à lista
   * @param {string} ip - IP do dispositivo
   */
  async addDevice(ip) {
    try {
      // Se já existe, atualiza timestamp
      if (this.devices.has(ip)) {
        const device = this.devices.get(ip);
        device.lastSeen = new Date();
        this.devices.set(ip, device);
        return device;
      }

      // Obtém informações do dispositivo
      const info = await shellyClient.getDeviceInfo(ip);

      const device = this.applyProfile({
        ...info,
        lastSeen: new Date(),
        discovered: new Date()
      });

      this.devices.set(ip, device);
      logger.info(`Dispositivo adicionado: ${device.name} (${device.model}) - ${ip}`);

      return device;
    } catch (error) {
      logger.error(`Erro ao adicionar dispositivo ${ip}: ${error.message}`);
    }
  }

  /**
   * Retorna todos os dispositivos descobertos
   * @returns {Array} - Lista de dispositivos
   */
  getDevices() {
    return Array.from(this.devices.values());
  }

  /**
   * Retorna um dispositivo específico por ID ou IP
   * @param {string} identifier - ID ou IP do dispositivo
   * @returns {Object|null} - Dispositivo ou null
   */
  getDevice(identifier) {
    // Primeiro tenta por IP
    if (this.devices.has(identifier)) {
      return this.devices.get(identifier);
    }

    // Depois tenta por ID
    for (const device of this.devices.values()) {
      if (device.id === identifier || device.mac === identifier) {
        return device;
      }
    }

    return null;
  }

  /**
   * Remove dispositivos que não respondem há muito tempo
   * @param {number} maxAge - Idade máxima em minutos (padrão: 30)
   */
  cleanupStaleDevices(maxAge = 30) {
    const now = new Date();
    const maxAgeMs = maxAge * 60 * 1000;

    for (const [ip, device] of this.devices.entries()) {
      const age = now - device.lastSeen;
      if (age > maxAgeMs) {
        logger.info(`Removendo dispositivo inativo: ${device.name} (${ip})`);
        this.devices.delete(ip);
      }
    }
  }

  /**
   * Força atualização de informações de um dispositivo
   * @param {string} ip - IP do dispositivo
   */
  async refreshDevice(ip) {
    try {
      const info = await shellyClient.getDeviceInfo(ip);
      const existing = this.devices.get(ip);

      const device = this.applyProfile({
        ...info,
        lastSeen: new Date(),
        discovered: existing?.discovered || new Date()
      });

      this.devices.set(ip, device);
      return device;
    } catch (error) {
      logger.error(`Erro ao atualizar dispositivo ${ip}: ${error.message}`);
      throw error;
    }
  }

  /**
   * Aplica metadados configurados ao dispositivo (sensores extras, nome amigável, etc.)
   * @param {Object} device
   * @returns {Object}
   */
  applyProfile(device) {
    const profile = deviceProfiles.getProfile(device.id);
    if (profile) {
      device.profile = profile;
      if (profile.displayName) {
        device.name = profile.displayName;
      }
    }
    return device;
  }

  /**
   * Retorna métricas básicas da descoberta para troubleshooting.
   */
  getStats() {
    return {
      devices: this.devices.size,
      fixedDevices: this.fixedDevices.length,
      failureCount: this.deviceFailures.size,
      scan: this.scanMetrics
    };
  }
}

module.exports = new DiscoveryService();
