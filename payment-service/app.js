const express = require('express');
const cors = require('cors');
const helmet = require('helmet');
const winston = require('winston');
const redis = require('redis');

// Configurar logger
const logger = winston.createLogger({
  level: 'info',
  format: winston.format.combine(
    winston.format.timestamp(),
    winston.format.errors({ stack: true }),
    winston.format.json()
  ),
  defaultMeta: { service: 'payment-service' },
  transports: [
    new winston.transports.Console(),
    new winston.transports.File({ filename: 'error.log', level: 'error' }),
    new winston.transports.File({ filename: 'combined.log' }),
  ],
});

const app = express();

// Middlewares
app.use(helmet());
app.use(cors());
app.use(express.json());

// Middleware de logging
app.use((req, res, next) => {
  logger.info(`Request: ${req.method} ${req.path}`, {
    ip: req.ip,
    userAgent: req.get('User-Agent'),
  });
  next();
});

// Rotas
app.post('/process', (req, res) => {
  const { orderId, amount } = req.body;
  logger.info(`Processing payment for order ${orderId}, amount: ${amount}`);
  // Simulação de processamento de pagamento
  setTimeout(() => {
    const success = Math.random() > 0.1; // 90% sucesso
    if (success) {
      logger.info(`Payment successful for order ${orderId}`);
      res.json({ status: 'success', orderId });
    } else {
      logger.error(`Payment failed for order ${orderId}`);
      res.status(400).json({ status: 'failed', orderId });
    }
  }, 1000);
});

// Middleware de tratamento de erros
app.use((err, req, res, next) => {
  logger.error('Error occurred', err);
  res.status(500).json({ error: 'Internal Server Error' });
});

// Subscrever a eventos do Redis
const subscriber = redis.createClient({ host: 'redis', port: 6379 });
subscriber.on('error', (err) => logger.error('Redis Subscriber Error', err));
subscriber.subscribe('orders');
subscriber.on('message', (channel, message) => {
  const event = JSON.parse(message);
  logger.info(`Received event on channel ${channel}:`, event);
  if (event.event === 'order_created') {
    // Simular processamento de pagamento baseado no evento
    logger.info(`Simulating payment processing for order ${event.orderId}`);
  }
});

const PORT = process.env.PORT || 3001;
app.listen(PORT, () => {
  logger.info(`Payment service running on port ${PORT}`);
});

module.exports = { app, logger };
