const express = require('express');
const cors = require('cors');
const helmet = require('helmet');
const winston = require('winston');

const sequelize = require('./src/config/database');
// Importar rotas
const productRoutes = require('./src/controllers/productController');
const orderRoutes = require('./src/controllers/orderController');
const userRoutes = require('./src/controllers/userController');
const authRoutes = require('./src/controllers/authController');

// Configurar logger
const logger = winston.createLogger({
  level: 'info',
  format: winston.format.combine(
    winston.format.timestamp(),
    winston.format.errors({ stack: true }),
    winston.format.json()
  ),
  defaultMeta: { service: 'main-service' },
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
app.use('/products', productRoutes);
app.use('/orders', orderRoutes);
app.use('/users', userRoutes);
app.use('/api/auth', authRoutes);

// Middleware de tratamento de erros
app.use((err, req, res, next) => {
  logger.error('Error occurred', { message: err.message, stack: err.stack });
  res.status(500).json({ error: err.message });
});

const PORT = process.env.PORT || 3000;

sequelize.sync().then(() => {
  app.listen(PORT, () => {
    logger.info(`Main service running on port ${PORT}`);
  });
}).catch(err => {
  logger.error('Unable to sync database:', err);
});

// Inicializar subscriber para eventos
const orderService = require('./src/services/OrderService');
orderService.subscribeToEvents();

module.exports = { app, logger };
