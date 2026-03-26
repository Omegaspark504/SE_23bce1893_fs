const express = require('express');
const router = express.Router();
const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const User = require('../models/Users'); // FIXED: Changed 'User' to 'Users'
const authMiddleware = require('../middleware/authMiddleware');
const { getFinancialAdvice } = require('../controllers/aiController');





// 1. REGISTER ROUTE
router.post('/register', async (req, res) => {
  try {
    const { name, email, password } = req.body;
    let user = await User.findOne({ email });
    if (user) return res.status(400).json({ message: 'User already exists' });

    const salt = await bcrypt.genSalt(10);
    const hashedPassword = await bcrypt.hash(password, salt);

    user = new User({ name, email, password: hashedPassword });
    await user.save();

    const token = jwt.sign({ id: user._id }, process.env.JWT_SECRET || 'your_jwt_secret', { expiresIn: '7d' });
    res.json({ token, user: { id: user._id, name: user.name, email: user.email } });
  } catch (error) {
    console.error(error);
    res.status(500).json({ message: 'Server Error during registration' });
  }
});

// 2. LOGIN ROUTE
router.post('/login', async (req, res) => {
  try {
    const { email, password } = req.body;
    const user = await User.findOne({ email });
    if (!user) return res.status(400).json({ message: 'Invalid credentials' });

    const isMatch = await bcrypt.compare(password, user.password);
    if (!isMatch) return res.status(400).json({ message: 'Invalid credentials' });

    const token = jwt.sign({ id: user._id }, process.env.JWT_SECRET || 'your_jwt_secret', { expiresIn: '7d' });
    res.json({ token, user: { id: user._id, name: user.name, email: user.email } });
  } catch (error) {
    console.error(error);
    res.status(500).json({ message: 'Server Error during login' });
  }
});

// 3. GET CURRENT USER (Used by Dashboard.jsx)
router.get('/me', authMiddleware, async (req, res) => {
  try {
    const user = await User.findById(req.user).select('-password');
    res.json(user);
  } catch (error) {
    console.error(error);
    res.status(500).json({ message: 'Server Error fetching user' });
  }
});

// 4. SETUP ROUTE (The Onboarding Wizard)
router.post('/setup', authMiddleware, async (req, res) => {
  try {
    const { 
      username, phone, dob, gender, location, language, 
      monthlyIncome, monthlyExpenses, 
      termsAccepted, privacyAccepted, dataConsent 
    } = req.body;
    
    const updatedUser = await User.findByIdAndUpdate(
      req.user,
      { 
        username, phone, dob, gender, location, language,
        monthlyIncome: Number(monthlyIncome), 
        monthlyExpenses: Number(monthlyExpenses),
        termsAccepted: Boolean(termsAccepted),
        privacyAccepted: Boolean(privacyAccepted),
        dataConsent: Boolean(dataConsent),
        isSetupComplete: true 
      },
      { new: true }
    ).select('-password'); 

    res.json(updatedUser);
  } catch (error) {
    console.error(error);
    res.status(500).json({ message: 'Server Error during setup' });
  }
});

// 5. AI CHAT ROUTE (Fixed 404)
router.post('/chat', authMiddleware, async (req, res) => {
  try {
    const { message } = req.body;
    
    // Find user by ID (from authMiddleware)
    const user = await User.findById(req.user);
    if (!user) return res.status(404).json({ message: "User not found" });

    // Call AI logic
    const advice = await getFinancialAdvice(user, message);
    
    res.json({ advice });
  } catch (error) {
    console.error("CHAT_ROUTE_ERROR:", error.message);
    res.status(500).json({ message: "Internal Server Error in AI Chat" });
  }
});

module.exports = router;