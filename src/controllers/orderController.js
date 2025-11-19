const express = require('express');
const router = express.Router();
const orderService = require('../services/OrderService');

// GET /api/orders
router.get('/', async (req, res, next) => {
  try {
    const orders = await orderService.getAllOrders();
    res.json(orders);
  } catch (error) {
    next(error);
  }
});

// GET /api/orders/:id
router.get('/:id', async (req, res, next) => {
  try {
    const order = await orderService.getOrderById(req.params.id);
    res.json(order);
  } catch (error) {
    if (error.message === 'Order not found') {
      res.status(404).json({ error: 'Order not found' });
    } else {
      next(error);
    }
  }
});

// POST /api/orders
router.post('/', async (req, res, next) => {
  try {
    const { userId, products } = req.body;
    const order = await orderService.createOrder(userId, products);
    res.status(201).json(order);
  } catch (error) {
    next(error);
  }
});

module.exports = router;
