const Order = require('../models/Order');
const redis = require('redis');
const util = require('util');

class OrderService {
  constructor() {
    this.redisClient = redis.createClient({
      host: process.env.REDIS_HOST || 'localhost',
      port: process.env.REDIS_PORT || 6379,
      family: 4, // Force IPv4
    });

    this.redisClient.on('error', (err) => {
      console.error('Redis Client Error', err);
    });

    this.redisGetAsync = util.promisify(this.redisClient.get).bind(this.redisClient);
    this.redisSetExAsync = util.promisify(this.redisClient.setex).bind(this.redisClient);
    this.redisScanStream = this.redisClient.scanStream.bind(this.redisClient);

    this.cacheKeyPrefix = 'orders_cache_';
  }

  async createOrder(userId, products) {
    try {
      const total = products.reduce((sum, p) => sum + (p.price * p.quantity), 0);

      const order = await Order.create({
        userId,
        products,
        total,
        status: 'pending',
      });

      // Publicar evento no Redis
      const event = {
        event: 'order_created',
        orderId: order.id,
        userId: order.userId,
        total: order.total,
        timestamp: new Date().toISOString(),
      };
      await this.redisClient.publish('orders', JSON.stringify(event));

      // Invalidate orders cache to reflect new order
      await this._invalidateCacheByPrefix(this.cacheKeyPrefix);

      console.log(`Order created and event published: ${order.id}`, event);
      return order;
    } catch (error) {
      console.error('Error creating order', error);
      throw error;
    }
  }

  async getAllOrders(page = 1, limit = 10) {
    const offset = (page - 1) * limit;
    const cacheKey = `${this.cacheKeyPrefix}${page}_${limit}`;

    try {
      // Check cache
      const cached = await this.redisGetAsync(cacheKey);
      if (cached) {
        console.log('Returning orders from cache');
        return JSON.parse(cached);
      }

      // Fetch from DB
      const result = await Order.findAndCountAll({
        limit,
        offset,
        order: [['createdAt', 'DESC']],
      });

      const response = {
        items: result.rows,
        total: result.count,
        page,
        pageCount: Math.ceil(result.count / limit),
      };

      // Cache the result for 60 seconds
      await this.redisSetExAsync(cacheKey, 60, JSON.stringify(response));

      return response;
    } catch (error) {
      console.error('Error in getAllOrders:', error);
      throw error;
    }
  }

  async getOrderById(id) {
    try {
      const order = await Order.findByPk(id);

      if (!order) {
        throw new Error('Order not found');
      }

      return order;
    } catch (error) {
      console.error('Error retrieving order', error);
      throw error;
    }
  }

  async updateOrder(id, updates) {
    try {
      const [updatedRowsCount, [updatedOrder]] = await Order.update(updates, {
        where: { id },
        returning: true,
      });

      if (updatedRowsCount === 0) {
        throw new Error('Order not found or no changes made');
      }

      // Invalidate orders cache since order data changed
      await this._invalidateCacheByPrefix(this.cacheKeyPrefix);

      return updatedOrder;
    } catch (error) {
      console.error('Error updating order', error);
      throw error;
    }
  }

  async deleteOrder(id) {
    try {
      const deletedCount = await Order.destroy({ where: { id } });

      if (deletedCount === 0) {
        throw new Error('Order not found');
      }

      // Invalidate orders cache on delete
      await this._invalidateCacheByPrefix(this.cacheKeyPrefix);

      return { id, deleted: true };
    } catch (error) {
      console.error('Error deleting order', error);
      throw error;
    }
  }

  // Helper to delete keys by prefix (invalidate cache)
  async _invalidateCacheByPrefix(prefix) {
    return new Promise((resolve, reject) => {
      const stream = this.redisScanStream({
        match: `${prefix}*`
      });

      stream.on('data', (keys) => {
        if (keys.length) {
          const pipeline = this.redisClient.pipeline();
          keys.forEach(key => pipeline.del(key));
          pipeline.exec().catch(err => console.error('Error deleting cache keys:', err));
        }
      });

      stream.on('end', resolve);
      stream.on('error', reject);
    });
  }

  async subscribeToEvents() {
    // This service only publishes events, subscription not needed here
    console.log('Order service ready to publish events');
  }
}

module.exports = new OrderService();
