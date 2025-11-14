const logger = require('../utils/logger');

/**
 * Middleware de tratamento de erros global
 */
function errorHandler(err, req, res, next) {
  logger.error(`Erro não tratado: ${err.message}`, {
    stack: err.stack,
    url: req.url,
    method: req.method
  });

  res.status(err.statusCode || 500).json({
    success: false,
    error: err.message || 'Erro interno do servidor',
    ...(process.env.NODE_ENV === 'development' && { stack: err.stack })
  });
}

/**
 * Middleware para rotas não encontradas
 */
function notFoundHandler(req, res) {
  res.status(404).json({
    success: false,
    error: 'Rota não encontrada',
    path: req.url
  });
}

module.exports = {
  errorHandler,
  notFoundHandler
};
