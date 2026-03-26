const express = require('express');
const router = express.Router();
const authMiddleware = require('../middleware/authMiddleware');
const Expense = require('../models/Expense');

// GET: Fetch all expenses for the logged-in user
router.get('/', authMiddleware, async (req, res) => {
  try {
    // Sort by date descending (newest first)
    const expenses = await Expense.find({ user: req.user }).sort({ date: -1 });
    res.json(expenses);
  } catch (error) {
    console.error(error);
    res.status(500).json({ message: 'Server Error' });
  }
});

// POST: Add a new expense
router.post('/', authMiddleware, async (req, res) => {
  try {
    const { description, category, amount, date } = req.body;
    
    const newExpense = new Expense({
      user: req.user, // Gotten from the authMiddleware token
      description,
      category,
      amount,
      date: date ? new Date(date) : Date.now()
    });

    const savedExpense = await newExpense.save();
    res.json(savedExpense);
  } catch (error) {
    console.error(error);
    res.status(500).json({ message: 'Server Error' });
  }
});

// DELETE: Remove an expense
router.delete('/:id', authMiddleware, async (req, res) => {
  try {
    await Expense.findByIdAndDelete(req.params.id);
    res.json({ message: 'Expense deleted' });
  } catch (error) {
    console.error(error);
    res.status(500).json({ message: 'Server Error' });
  }
});

module.exports = router;