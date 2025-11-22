const express = require('express');
const cors = require('cors');
const helmet = require('helmet');
const winston = require('winston');

// Importar rotas
const productRoutes = require('./src/controllers/productController');
const orderRoutes = require('./src/controllers/orderController');
const userRoutes = require('./src/controllers/userController');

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

// Configurar Sequelize
const sequelize = new Sequelize(
  process.env.DB_NAME || 'caps_look_db',
  process.env.DB_USER || 'root',
  process.env.DB_PASSWORD || 'password',
  {
    host: process.env.DB_HOST || 'localhost',
    port: process.env.DB_PORT || 3306,
    dialect: 'mysql',
    logging: (msg) => logger.info(msg),
  }
);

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

// Middleware de tratamento de erros
app.use((err, req, res, next) => {
  logger.error('Error occurred', err);
  res.status(500).json({ error: 'Internal Server Error' });
});

const PORT = process.env.PORT || 3000;
app.listen(PORT, () => {
  logger.info(`Server running on port ${PORT}`);
});

// Inicializar subscriber para eventos
const orderService = require('./src/services/OrderService');
orderService.subscribeToEvents();

module.exports = { app, logger };
