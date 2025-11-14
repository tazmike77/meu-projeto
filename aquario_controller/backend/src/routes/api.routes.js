const express = require('express');
const devicesController = require('../controllers/devices.controller');

const router = express.Router();

/**
 * Rotas da API REST para dispositivos Shelly
 */

// Lista todos os dispositivos
router.get('/devices', devicesController.listDevices.bind(devicesController));

// Overviews agregados
router.get('/power', devicesController.getPowerOverview.bind(devicesController));
router.get('/temperature', devicesController.getTemperatureOverview.bind(devicesController));

// Força nova descoberta
router.post('/devices/discover', devicesController.forceDiscovery.bind(devicesController));

// Informações de um dispositivo específico
router.get('/devices/:id', devicesController.getDevice.bind(devicesController));

// Status completo do dispositivo
router.get('/devices/:id/status', devicesController.getDeviceStatus.bind(devicesController));
router.get('/devices/:id/overview', devicesController.getDeviceOverview.bind(devicesController));

// Controle de relés
router.post('/devices/:id/relay', devicesController.controlRelay.bind(devicesController)); // Formato simplificado
router.post('/devices/:id/relay/:relay/on', devicesController.turnRelayOn.bind(devicesController));
router.post('/devices/:id/relay/:relay/off', devicesController.turnRelayOff.bind(devicesController));
router.post('/devices/:id/relay/:relay/toggle', devicesController.toggleRelay.bind(devicesController));
router.get('/relay/:id', devicesController.getRelayLegacy.bind(devicesController));
router.post('/relay/:id', devicesController.legacyToggleRelay.bind(devicesController));

// Temperatura
router.get('/devices/:id/temperature', devicesController.getTemperature.bind(devicesController));
router.get('/devices/:id/temperature/history', devicesController.getTemperatureHistory.bind(devicesController));

// Energia
router.get('/devices/:id/power', devicesController.getPower.bind(devicesController));
router.get('/devices/:id/power/history', devicesController.getPowerHistory.bind(devicesController));

module.exports = router;
