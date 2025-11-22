const Product = require('../models/Product');
const redis = require('redis');

class ProductService {
  constructor() {
    this.redisClient = redis.createClient({
      host: process.env.REDIS_HOST || 'localhost',
      port: process.env.REDIS_PORT || 6379,
    });
    this.redisClient.on('error', (err) => console.error('Redis Client Error', err));
    this.redisClient.connect();
  }

  async getAllProducts() {
    const cacheKey = 'products:all';
    try {
      const cached = await this.redisClient.get(cacheKey);
      if (cached) {
        console.log('Products retrieved from cache');
        return JSON.parse(cached);
      }
    } catch (err) {
      console.error('Cache read error:', err);
    }

    // Fetch from DB
    const products = await Product.findAll();
    console.log('Products retrieved from DB');

    // Cache the result
    try {
      await this.redisClient.setEx(cacheKey, 3600, JSON.stringify(products)); // TTL 1 hour
    } catch (err) {
      console.error('Cache write error:', err);
    }

    return products;
  }

  async getProductById(id) {
    const cacheKey = `product:${id}`;
    try {
      const cached = await this.redisClient.get(cacheKey);
      if (cached) {
        console.log(`Product ${id} retrieved from cache`);
        return JSON.parse(cached);
      }
    } catch (err) {
      console.error('Cache read error:', err);
    }

    // Fetch from DB
    const product = await Product.findByPk(id);
    if (!product) return null;
    console.log(`Product ${id} retrieved from DB`);

    // Cache the result
    try {
      await this.redisClient.setEx(cacheKey, 3600, JSON.stringify(product));
    } catch (err) {
      console.error('Cache write error:', err);
    }

    return product;
  }

  async updateProduct(id, updates) {
    // Update in DB
    const [updatedRows] = await Product.update(updates, { where: { id } });
    if (updatedRows === 0) return null;

    const updatedProduct = await Product.findByPk(id);
    console.log(`Product ${id} updated in DB`);

    // Invalidate cache
    try {
      await this.redisClient.del(`product:${id}`);
      await this.redisClient.del('products:all');
    } catch (err) {
      console.error('Cache invalidation error:', err);
    }

    return updatedProduct;
  }

  async createProduct(productData) {
    const product = await Product.create(productData);
    console.log(`Product ${product.id} created in DB`);

    // Invalidate cache
    try {
      await this.redisClient.del('products:all');
    } catch (err) {
      console.error('Cache invalidation error:', err);
    }

    return product;
  }
}

module.exports = new ProductService();
