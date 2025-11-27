const Product = require('../models/Product');
const redis = require('redis');
const util = require('util');

class ProductService {
  constructor() {
    this.redisClient = redis.createClient({
      host: process.env.REDIS_HOST || 'localhost',
      port: process.env.REDIS_PORT || 6379,
      family: 4, // Force IPv4
    });

    this.redisClient.on('error', (err) => {
      console.error('Redis Client Error', err);
    });

    // Promisify Redis methods for async/await
    this.redisGetAsync = util.promisify(this.redisClient.get).bind(this.redisClient);
    this.redisSetExAsync = util.promisify(this.redisClient.setex).bind(this.redisClient);
    this.redisScanStream = this.redisClient.scanStream.bind(this.redisClient);

    this.cacheKeyPrefix = 'products_cache_';
  }

  async getAllProducts(page = 1, limit = 10) {
    const offset = (page - 1) * limit;
    const cacheKey = `${this.cacheKeyPrefix}${page}_${limit}`;

    try {
      // Check cache
      const cached = await this.redisGetAsync(cacheKey);
      if (cached) {
        console.log('Returning products from cache');
        return JSON.parse(cached);
      }

      // Fetch from DB
      const result = await Product.findAndCountAll({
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
      console.error('Error in getAllProducts:', error);
      throw error;
    }
  }

  async getProductById(id) {
    try {
      const product = await Product.findByPk(id);

      if (!product) {
        throw new Error('Product not found');
      }

      return product;
    } catch (error) {
      console.error(`Error getting product by id ${id}:`, error);
      throw error;
    }
  }

  async updateProduct(id, updates) {
    try {
      const [updatedRowsCount, [updatedProduct]] = await Product.update(updates, {
        where: { id },
        returning: true,
      });

      if (updatedRowsCount === 0) {
        throw new Error('Product not found or no changes made');
      }

      // Invalidate all product list caches since data changed
      await this._invalidateCacheByPrefix(this.cacheKeyPrefix);

      return updatedProduct;
    } catch (error) {
      console.error(`Error updating product ${id}:`, error);
      throw error;
    }
  }

  async createProduct(productData) {
    try {
      const newProduct = await Product.create(productData);
      // Invalidate all caches since new data added
      await this._invalidateCacheByPrefix(this.cacheKeyPrefix);
      return newProduct;
    } catch (error) {
      console.error('Error creating product:', error);
      throw error;
    }
  }

  async deleteProduct(id) {
    try {
      const deletedCount = await Product.destroy({ where: { id } });

      if (deletedCount === 0) {
        throw new Error('Product not found');
      }

      // Invalidate caches on delete
      await this._invalidateCacheByPrefix(this.cacheKeyPrefix);

      return { id, deleted: true };
    } catch (error) {
      console.error(`Error deleting product ${id}:`, error);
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
}

module.exports = new ProductService();
