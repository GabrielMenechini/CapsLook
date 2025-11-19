const Order = require('../models/Order');

class OrderService {
  constructor() {
    this.pubSubChannel = 'orders';
    this.orders = []; // In-memory storage for orders
    // Redis disabled for now
  }

  async createOrder(userId, products) {
    try {
      const orderId = Date.now(); // Simple ID generation
      const total = products.reduce((sum, p) => sum + (p.price * p.quantity), 0);
      const order = new Order(orderId, userId, products, total, 'pending');

      // Store order in memory
      this.orders.push(order);

      // Publish event (disabled)
      console.log(`Order created (pub/sub disabled): ${orderId}`, {
        event: 'order_created',
        orderId,
        userId,
        total,
        timestamp: new Date().toISOString(),
      });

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
      // Subscription disabled
      console.log('Order events subscription disabled (Redis not running)');
    } catch (error) {
      console.error('Error subscribing to events:', error);
    }
  }
}

module.exports = new OrderService();
