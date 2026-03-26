const mongoose = require('mongoose');

const UserSchema = new mongoose.Schema({
  // 0. Core Auth (Collected during Signup)
  name: { type: String, required: true },
  email: { type: String, required: true, unique: true },
  password: { type: String, required: true },
  
  // 1. Basic Profile
  username: { type: String, default: '' },
  phone: { type: String, default: '' },
  profilePicture: { type: String, default: '' }, // We'll store an image URL here later
  
  // 2. Personal Details
  dob: { type: Date },
  gender: { type: String, default: '' },
  location: { type: String, default: '' },
  language: { type: String, default: 'English' },
  
  // 3. Financial Baseline
  monthlyIncome: { type: Number, default: 0 },
  monthlyExpenses: { type: Number, default: 0 },
  
  // 4. Permissions & Consent
  termsAccepted: { type: Boolean, default: false },
  privacyAccepted: { type: Boolean, default: false },
  dataConsent: { type: Boolean, default: false },
  
  // 5. Portfolio
  portfolio: [
    {
      symbol: { type: String, required: true },
      companyName: { type: String, default: '' },
      shares: { type: Number, required: true, default: 0 },
      avgPrice: { type: Number, required: true, default: 0 },
      currentPrice: { type: Number, default: 0 },
      createdAt: { type: Date, default: Date.now }
    }
  ],

  // System Flags
  isSetupComplete: { type: Boolean, default: false }
  
}, { timestamps: true });

module.exports = mongoose.model('User', UserSchema);