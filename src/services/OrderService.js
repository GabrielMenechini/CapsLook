const Order = require('../models/Order');
const redis = require('redis');

class OrderService {
  constructor() {
    this.pubSubChannel = 'orders';
    this.redisClient = redis.createClient({
      host: process.env.REDIS_HOST || 'localhost',
      port: process.env.REDIS_PORT || 6379,
    });
    this.redisClient.on('error', (err) => console.error('Redis Client Error', err));
    this.redisClient.connect();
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

      // Publish event
      await this.redisClient.publish(this.pubSubChannel, JSON.stringify({
        event: 'order_created',
        orderId: order.id,
        userId,
        total,
        timestamp: new Date().toISOString(),
      }));

      console.log(`Order created: ${order.id}`);
      return order;
    } catch (error) {
      console.error('Error creating order', error);
      throw error;
    }
  }

  async getAllOrders() {
    try {
      return await Order.findAll();
    } catch (error) {
      console.error('Error retrieving orders', error);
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

  async updateOrderStatus(id, status) {
    try {
      const [updatedRows] = await Order.update({ status }, { where: { id } });
      if (updatedRows === 0) {
        throw new Error('Order not found');
      }
      const updatedOrder = await Order.findByPk(id);
      console.log(`Order ${id} status updated to ${status}`);
      return updatedOrder;
    } catch (error) {
      console.error('Error updating order status', error);
      throw error;
    }
  }

  async subscribeToEvents() {
    try {
      const subscriber = this.redisClient.duplicate();
      await subscriber.connect();
      await subscriber.subscribe(this.pubSubChannel, (message) => {
        console.log('Received order event:', JSON.parse(message));
        // Handle event (e.g., notify payment service)
      });
      console.log('Subscribed to order events');
    } catch (error) {
      console.error('Error subscribing to events:', error);
    }
  }
}

module.exports = new OrderService();
