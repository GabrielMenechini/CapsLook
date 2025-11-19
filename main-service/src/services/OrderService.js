const Order = require('../models/Order');
const redis = require('redis');

class OrderService {
  constructor() {
    this.pubSubChannel = 'orders';
    this.orders = []; // In-memory storage for orders
    this.publisher = redis.createClient({ host: 'redis', port: 6379 });
    this.publisher.on('error', (err) => console.error('Redis Publisher Error', err));
  }

  async createOrder(userId, products) {
    try {
      const orderId = Date.now(); // Simple ID generation
      const total = products.reduce((sum, p) => sum + (p.price * p.quantity), 0);
      const order = new Order(orderId, userId, products, total, 'pending');

      // Store order in memory
      this.orders.push(order);

      // Publish event
      const event = {
        event: 'order_created',
        orderId,
        userId,
        total,
        timestamp: new Date().toISOString(),
      };
      await this.publisher.publish(this.pubSubChannel, JSON.stringify(event));
      console.log(`Order created and event published: ${orderId}`, event);

      return order;
    } catch (error) {
      console.error('Error creating order', error);
      throw error;
    }
  }

  async getAllOrders() {
    try {
      return this.orders;
    } catch (error) {
      console.error('Error retrieving orders', error);
      throw error;
    }
  }

  async getOrderById(id) {
    try {
      const order = this.orders.find(o => o.id == id);
      if (!order) {
        throw new Error('Order not found');
      }
      return order;
    } catch (error) {
      console.error('Error retrieving order', error);
      throw error;
    }
  }

  async subscribeToEvents() {
    try {
      // No subscription needed here, as main-service publishes
      console.log('Order service ready to publish events');
    } catch (error) {
      console.error('Error in subscribeToEvents:', error);
    }
  }
}

module.exports = new OrderService();
