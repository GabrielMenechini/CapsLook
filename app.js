const express = require('express');
const cors = require('cors');
const helmet = require('helmet');
const winston = require('winston');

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
  defaultMeta: { service: 'caps-look-backend' },
  transports: [
    new winston.transports.Console(),
    new winston.transports.File({ filename: 'error.log', level: 'error' }),
    new winston.transports.File({ filename: 'combined.log' }),
  ],
});

const sequelize = require('./src/config/database');

// Testar conexão com DB
sequelize.authenticate()
  .then(() => logger.info('Database connection established successfully.'))
  .catch((err) => logger.error('Unable to connect to the database:', err));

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
app.use('/api/products', productRoutes);
app.use('/api/orders', orderRoutes);
app.use('/api/users', userRoutes);
app.use('/api/auth', authRoutes);

// Middleware de tratamento de erros
app.use((err, req, res, next) => {
  logger.error('Error occurred', err);
  res.status(500).json({ error: 'Internal Server Error' });
});

const PORT = process.env.PORT || 3001;
app.listen(PORT, () => {
  logger.info(`Server running on port ${PORT}`);
});

// Inicializar subscriber para eventos
const orderService = require('./src/services/OrderService');
orderService.subscribeToEvents();

module.exports = { app, logger };
