const express = require('express');
const router = express.Router();
const User = require('../models/User');

// Simulação de usuários (em produção, usar DB)
const users = [
  new User(1, 'João Silva', 'joao@email.com'),
  new User(2, 'Maria Santos', 'maria@email.com'),
];

// GET /api/users
router.get('/', (req, res) => {
  res.json(users);
});

// GET /api/users/:id
router.get('/:id', (req, res) => {
  const user = users.find(u => u.id == req.params.id);
  if (user) {
    res.json(user);
  } else {
    res.status(404).json({ error: 'User not found' });
  }
});

module.exports = router;
