class Order {
  constructor(id, userId, products, total, status) {
    this.id = id;
    this.userId = userId;
    this.products = products; // Array of { productId, quantity }
    this.total = total;
    this.status = status; // e.g., 'pending', 'completed'
    this.createdAt = new Date();
  }
}

module.exports = Order;
