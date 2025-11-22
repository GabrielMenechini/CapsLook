const Product = require('../models/Product');

class ProductService {
  constructor() {
    // Redis disabled for now
  }

  async getAllProducts() {
    // Simulate database fetch (in real app, use DB)
    const products = [
      new Product(1, 'Mouse Gamer', 'Mouse óptico para jogos', 150.00, 'Periféricos', 50),
      new Product(2, 'Teclado Mecânico', 'Teclado RGB mecânico', 300.00, 'Periféricos', 30),
      new Product(3, 'Monitor 24"', 'Monitor Full HD 24 polegadas', 800.00, 'Monitores', 20),
    ];

    // Cache disabled for now since Redis is not running
    console.log('Products retrieved (cache disabled)');
    return products;
  }

  async getProductById(id) {
    // Simulate DB fetch
    const product = new Product(id, 'Produto Exemplo', 'Descrição', 100.00, 'Categoria', 10);
    console.log(`Product ${id} retrieved (cache disabled)`);
    return product;
  }

  async updateProduct(id, updates) {
    console.log(`Product ${id} updated (cache disabled)`);
    // Simulate update
    return { id, ...updates };
  }

  async createProduct(productData) {
    console.log('Product created (cache disabled)');
    // Simulate creation
    const newProduct = new Product(Date.now(), productData.name, productData.description, productData.price, productData.category, productData.stock);
    return newProduct;
  }

  async deleteProduct(id) {
    console.log(`Product ${id} deleted (cache disabled)`);
    // Simulate deletion
    return { id, deleted: true };
  }
}

module.exports = new ProductService();
