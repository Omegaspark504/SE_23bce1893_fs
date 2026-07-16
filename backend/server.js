require('dotenv').config();
const express = require('express');
const mongoose = require('mongoose');
const cors = require('cors');

const app = express();

// Middleware
app.use(express.json());
app.use(cors());

// Define Routes
app.use('/api/auth', require('./routes/authRoutes'));
app.use('/api/ai', require('./routes/aiRoutes'));
app.use('/api/portfolio', require('./routes/portfolioRoutes'));
app.use('/api/expenses', require('./routes/expenseRoutes'));
app.use('/api/ml', require('./routes/mlRoutes'));
app.use('/api/market', require('./routes/marketRoutes'));

// Basic Test Route
app.get('/', (req, res) => {
  res.send('Intelligent Finance API is running...');
});

// Database Connection & Server Start
const PORT = process.env.PORT || 5000;

mongoose.connect(process.env.MONGO_URI)
  .then(() => {
    console.log('✅ Successfully connected to MongoDB Atlas');
    app.listen(PORT, () => {
      console.log(`🚀 Server is running on port ${PORT}`);
    });
  })
  .catch((error) => {
    console.error('❌ Error connecting to MongoDB:', error.message);
  });