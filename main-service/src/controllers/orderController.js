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

// PUT /api/orders/:id - update order by id
router.put('/:id', async (req, res, next) => {
  try {
    const updates = req.body;
    const updatedOrder = await orderService.updateOrder(req.params.id, updates);
    res.json(updatedOrder);
  } catch (error) {
    next(error);
  }
});

// DELETE /api/orders/:id - delete order by id
router.delete('/:id', async (req, res, next) => {
  try {
    const result = await orderService.deleteOrder(req.params.id);
    res.json(result);
  } catch (error) {
    next(error);
  }
});

module.exports = router;
