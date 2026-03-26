const express = require('express');
const router = express.Router();
const authMiddleware = require('../middleware/authMiddleware');
const User = require('../models/Users');
const Expense = require('../models/Expense');
const { getFinancialAdvice, getFinancialSummary } = require('../controllers/aiController');

// POST: Chat with AI Advisor
router.post('/chat', authMiddleware, async (req, res) => {
  try {
    const { message } = req.body;
    const user = await User.findById(req.user);
    const expenses = await Expense.find({ user: req.user }).sort({ date: -1 });
    
    const advice = await getFinancialAdvice(user, message, expenses);
    
    res.json({ advice });
  } catch (error) {
    console.error("AI Error:", error);
    res.status(500).json({ message: "AI Advisor is currently offline." });
  }
});

// GET: Get financial summary
router.get('/summary', authMiddleware, async (req, res) => {
  try {
    const user = await User.findById(req.user);
    const expenses = await Expense.find({ user: req.user }).sort({ date: -1 });
    
    const { summary, suggestions } = await getFinancialSummary(user, expenses);
    
    res.json({ summary, suggestions });
  } catch (error) {
    console.error("Summary Error:", error);
    res.status(500).json({ message: "Unable to generate summary." });
  }
});

module.exports = router;