const express = require('express');
const fs = require('fs');
const path = require('path');
const router = express.Router();

const DATA_FILE = path.join(__dirname, '../../data/debts.json');

function readDebts() {
  try {
    const data = fs.readFileSync(DATA_FILE, 'utf8');
    return JSON.parse(data);
  } catch {
    return [];
  }
}

function writeDebts(debts) {
  fs.writeFileSync(DATA_FILE, JSON.stringify(debts, null, 2));
}

let nextId = (() => {
  const debts = readDebts();
  if (debts.length === 0) return 1;
  return Math.max(...debts.map(d => Number(d.id))) + 1;
})();

// Get all debts
router.get('/', (req, res) => {
  res.json(readDebts());
});

// Add a debt
router.post('/', (req, res) => {
  const { name, totalBalance, monthlyPayment, apr } = req.body;
  const debt = {
    id: String(nextId++),
    name,
    totalBalance: parseFloat(totalBalance),
    monthlyPayment: parseFloat(monthlyPayment),
    apr: parseFloat(apr),
    createdAt: new Date()
  };
  const debts = readDebts();
  debts.push(debt);
  writeDebts(debts);
  res.status(201).json(debt);
});

// Update a debt
router.put('/:id', (req, res) => {
  const { id } = req.params;
  const { name, totalBalance, monthlyPayment, apr } = req.body;
  const debts = readDebts();
  const index = debts.findIndex(d => d.id === id);
  if (index === -1) return res.status(404).json({ error: 'Debt not found' });

  debts[index] = {
    ...debts[index],
    name: name !== undefined ? name : debts[index].name,
    totalBalance: totalBalance !== undefined ? parseFloat(totalBalance) : debts[index].totalBalance,
    monthlyPayment: monthlyPayment !== undefined ? parseFloat(monthlyPayment) : debts[index].monthlyPayment,
    apr: apr !== undefined ? parseFloat(apr) : debts[index].apr,
  };
  writeDebts(debts);
  res.json(debts[index]);
});

// Delete a debt
router.delete('/:id', (req, res) => {
  const { id } = req.params;
  let debts = readDebts();
  debts = debts.filter(d => d.id !== id);
  writeDebts(debts);
  res.status(204).send();
});

module.exports = router;
