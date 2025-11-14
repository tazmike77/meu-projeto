require('dotenv').config();
const express = require('express');
const cors = require('cors');
const helmet = require('helmet');
const compression = require('compression');
const http = require('http');

const logger = require('./utils/logger');
const apiRoutes = require('./routes/api.routes');
const { errorHandler, notFoundHandler } = require('./middleware/errorHandler');

// Services
const discoveryService = require('./services/discovery');
const pollingService = require('./services/polling');
const websocketService = require('./services/websocket');
const cacheService = require('./services/cache');
const wsMonitor = require('./utils/websocket-monitor');
const influxService = require('./services/influx');

/**
 * Servidor principal do backend Shelly
 */
class Server {
  constructor() {
    this.app = express();
    this.server = null;
    this.port = process.env.PORT || 3001;
  }

  /**
   * Configura middlewares do Express
   */
  setupMiddlewares() {
    // Security
    this.app.use(helmet());

    // CORS
    this.app.use(cors({
      origin: process.env.CORS_ORIGIN || '*',
      methods: ['GET', 'POST', 'PUT', 'DELETE'],
      credentials: true
    }));

    // Body parsing
    this.app.use(express.json());
    this.app.use(express.urlencoded({ extended: true }));

    // Compression
    this.app.use(compression());

    // Request logging
    this.app.use((req, res, next) => {
      logger.debug(`${req.method} ${req.url}`);
      next();
    });
  }

  /**
   * Configura rotas da API
   */
  setupRoutes() {
    // Health check
    this.app.get('/health', (req, res) => {
      res.json({
        status: 'ok',
        uptime: process.uptime(),
        timestamp: new Date().toISOString(),
        services: {
          discovery: discoveryService.getDevices().length,
          polling: pollingService.getStats(),
          websocket: {
            clients: websocketService.getClientCount()
          },
          cache: cacheService.getStats()
        }
      });
    });

    // WebSocket debug/monitor endpoint
    this.app.get('/debug/websocket', (req, res) => {
      res.json({
        monitor: wsMonitor.getStats(),
        timestamp: new Date().toISOString()
      });
    });

    // API routes
    this.app.use('/api', apiRoutes);

    // 404 handler
    this.app.use(notFoundHandler);

    // Error handler
    this.app.use(errorHandler);
  }

  /**
   * Inicializa serviços
   */
  async initializeServices() {
    logger.info('Inicializando serviços...');

    try {
      // Inicia descoberta de dispositivos
      discoveryService.start();

      // Aguarda 3 segundos para descoberta inicial
      await new Promise(resolve => setTimeout(resolve, 3000));

      // Configura callback do polling para WebSocket
      pollingService.setWebSocketCallback((event, data) => {
        switch (event) {
          case 'status':
            websocketService.sendDeviceStatus(data.deviceId, data.deviceName, data.data);
            break;
          case 'temperature':
            websocketService.sendTemperature(data.deviceId, data.deviceName, data.data);
            break;
          case 'power':
            websocketService.sendPower(data.deviceId, data.deviceName, data.data);
            break;
        }
      });

      // Inicia polling
      pollingService.start();

      logger.info('Serviços inicializados com sucesso');
    } catch (error) {
      logger.error(`Erro ao inicializar serviços: ${error.message}`);
      throw error;
    }
  }

  /**
   * Inicia o servidor
   */
  async start() {
    try {
      // Setup middlewares e rotas
      this.setupMiddlewares();
      this.setupRoutes();

      // Inicializa integrações externas
      influxService.initialize();

      // Cria servidor HTTP
      this.server = http.createServer(this.app);

      // Inicializa WebSocket
      websocketService.initialize(this.server);

      // Inicializa serviços
      await this.initializeServices();

      // Inicia servidor
      this.server.listen(this.port, '0.0.0.0', () => {
        logger.info(`=================================================`);
        logger.info(`Servidor Shelly Backend rodando`);
        logger.info(`Porta: ${this.port}`);
        logger.info(`API: http://localhost:${this.port}/api`);
        logger.info(`WebSocket: ws://localhost:${this.port}/ws`);
        logger.info(`Health: http://localhost:${this.port}/health`);
        logger.info(`=================================================`);
      });

      // Cleanup periódico de dispositivos inativos (a cada 10 minutos)
      setInterval(() => {
        discoveryService.cleanupStaleDevices(30);
      }, 10 * 60 * 1000);

    } catch (error) {
      logger.error(`Erro ao iniciar servidor: ${error.message}`);
      process.exit(1);
    }
  }

  /**
   * Para o servidor gracefully
   */
  async stop() {
    logger.info('Parando servidor...');

    // Para serviços
    pollingService.stop();
    discoveryService.stop();
    websocketService.close();

    // Fecha servidor HTTP
    if (this.server) {
      await new Promise((resolve) => {
        this.server.close(resolve);
      });
    }

    logger.info('Servidor parado');
  }
}

// Cria e inicia servidor
const server = new Server();

// Handlers de sinais para graceful shutdown
process.on('SIGTERM', async () => {
  logger.info('SIGTERM recebido');
  await server.stop();
  process.exit(0);
});

process.on('SIGINT', async () => {
  logger.info('SIGINT recebido');
  await server.stop();
  process.exit(0);
});

// Handler de erros não tratados
process.on('uncaughtException', (error) => {
  logger.error(`Exceção não tratada: ${error.message}`, { stack: error.stack });
  process.exit(1);
});

process.on('unhandledRejection', (reason, promise) => {
  logger.error(`Promise rejection não tratada: ${reason}`);
  process.exit(1);
});

// Inicia servidor
server.start();

module.exports = server;
