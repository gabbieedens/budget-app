const express = require('express');
const router = express.Router();

// In-memory storage (replace with database in production)
let transactions = [];
let nextId = 1;

// Get all transactions
router.get('/', (req, res) => {
  res.json(transactions);
});

// Add a transaction
router.post('/', (req, res) => {
  const { description, amount, type } = req.body;

  const transaction = {
    _id: String(nextId++),
    description,
    amount,
    type,
    date: new Date()
  };

  transactions.push(transaction);
  res.status(201).json(transaction);
});

// Delete a transaction
router.delete('/:id', (req, res) => {
  const { id } = req.params;
  transactions = transactions.filter(t => t._id !== id);
  res.status(204).send();
});

module.exports = router;
