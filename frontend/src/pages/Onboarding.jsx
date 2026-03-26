import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import API from '../api/axios';
import { UserCircle, MapPin, DollarSign, ShieldCheck, ArrowRight, ArrowLeft } from 'lucide-react';

const Onboarding = () => {
  const [currentStep, setCurrentStep] = useState(1);
  const [formData, setFormData] = useState({
    username: '', phone: '',
    dob: '', gender: '', location: '', language: 'English',
    monthlyIncome: '', monthlyExpenses: '',
    termsAccepted: false, privacyAccepted: false, dataConsent: false
  });
  
  const navigate = useNavigate();

  const handleNext = () => setCurrentStep(prev => prev + 1);
  const handleBack = () => setCurrentStep(prev => prev - 1);

  const handleSubmit = async (e) => {
    e.preventDefault();
    try {
      await API.post('/auth/setup', formData);
      navigate('/dashboard');
    } catch (err) {
      alert("Failed to save setup data.");
      console.error(err);
    }
  };

  // --- STEP 1: BASIC PROFILE ---
  const renderStep1 = () => (
    <div className="space-y-4 animate-in fade-in slide-in-from-right-4 duration-500">
      <h2 className="text-2xl font-bold text-slate-800 mb-6 flex items-center"><UserCircle className="mr-2 text-blue-600"/> Basic Profile</h2>
      <p className="text-sm text-slate-500 mb-4">You already provided your name and email. Let's get a few more details.</p>
      <div>
        <label className="block text-sm font-medium text-slate-700 mb-1">Username / Display Name</label>
        <input type="text" placeholder="e.g. FinanceWizard99" className="w-full p-3 border border-slate-200 rounded-lg focus:ring-2 focus:ring-blue-500 outline-none"
          value={formData.username} onChange={(e) => setFormData({...formData, username: e.target.value})} />
      </div>
      <div>
        <label className="block text-sm font-medium text-slate-700 mb-1">Phone Number</label>
        <input type="tel" placeholder="+1 (555) 000-0000" className="w-full p-3 border border-slate-200 rounded-lg focus:ring-2 focus:ring-blue-500 outline-none"
          value={formData.phone} onChange={(e) => setFormData({...formData, phone: e.target.value})} />
      </div>
    </div>
  );

  // --- STEP 2: PERSONAL DETAILS ---
  const renderStep2 = () => (
    <div className="space-y-4 animate-in fade-in slide-in-from-right-4 duration-500">
      <h2 className="text-2xl font-bold text-slate-800 mb-6 flex items-center"><MapPin className="mr-2 text-indigo-600"/> Personal Details</h2>
      <div className="grid grid-cols-2 gap-4">
        <div>
          <label className="block text-sm font-medium text-slate-700 mb-1">Date of Birth</label>
          <input type="date" className="w-full p-3 border border-slate-200 rounded-lg focus:ring-2 focus:ring-blue-500 outline-none"
            value={formData.dob} onChange={(e) => setFormData({...formData, dob: e.target.value})} />
        </div>
        <div>
          <label className="block text-sm font-medium text-slate-700 mb-1">Gender</label>
          <select className="w-full p-3 border border-slate-200 rounded-lg focus:ring-2 focus:ring-blue-500 outline-none bg-white"
            value={formData.gender} onChange={(e) => setFormData({...formData, gender: e.target.value})}>
            <option value="">Select...</option>
            <option value="Male">Male</option>
            <option value="Female">Female</option>
            <option value="Other">Other</option>
          </select>
        </div>
      </div>
      <div className="grid grid-cols-2 gap-4">
        <div>
          <label className="block text-sm font-medium text-slate-700 mb-1">City, Country</label>
          <input type="text" placeholder="New York, USA" className="w-full p-3 border border-slate-200 rounded-lg focus:ring-2 focus:ring-blue-500 outline-none"
            value={formData.location} onChange={(e) => setFormData({...formData, location: e.target.value})} />
        </div>
        <div>
          <label className="block text-sm font-medium text-slate-700 mb-1">Language</label>
          <select className="w-full p-3 border border-slate-200 rounded-lg focus:ring-2 focus:ring-blue-500 outline-none bg-white"
            value={formData.language} onChange={(e) => setFormData({...formData, language: e.target.value})}>
            <option value="English">English</option>
            <option value="Spanish">Spanish</option>
            <option value="French">French</option>
          </select>
        </div>
      </div>
    </div>
  );

  // --- STEP 3: FINANCIALS ---
  const renderStep3 = () => (
    <div className="space-y-4 animate-in fade-in slide-in-from-right-4 duration-500">
      <h2 className="text-2xl font-bold text-slate-800 mb-6 flex items-center"><DollarSign className="mr-2 text-green-600"/> Financial Baseline</h2>
      <div>
        <label className="block text-sm font-medium text-slate-700 mb-1">Monthly Earnings ($)</label>
        <input type="number" required placeholder="5000" className="w-full p-3 border border-slate-200 rounded-lg focus:ring-2 focus:ring-green-500 outline-none"
          value={formData.monthlyIncome} onChange={(e) => setFormData({...formData, monthlyIncome: e.target.value})} />
      </div>
      <div>
        <label className="block text-sm font-medium text-slate-700 mb-1">Estimated Monthly Expenses ($)</label>
        <input type="number" required placeholder="3000" className="w-full p-3 border border-slate-200 rounded-lg focus:ring-2 focus:ring-red-500 outline-none"
          value={formData.monthlyExpenses} onChange={(e) => setFormData({...formData, monthlyExpenses: e.target.value})} />
      </div>
    </div>
  );

  // --- STEP 4: CONSENT ---
  const renderStep4 = () => (
    <div className="space-y-4 animate-in fade-in slide-in-from-right-4 duration-500">
      <h2 className="text-2xl font-bold text-slate-800 mb-6 flex items-center"><ShieldCheck className="mr-2 text-purple-600"/> Permissions & Consent</h2>
      
      <div className="space-y-4 bg-slate-50 p-6 rounded-xl border border-slate-200">
        <label className="flex items-start space-x-3 cursor-pointer">
          <input type="checkbox" required className="w-5 h-5 mt-0.5 text-blue-600 rounded border-slate-300 focus:ring-blue-500"
            checked={formData.termsAccepted} onChange={(e) => setFormData({...formData, termsAccepted: e.target.checked})} />
          <span className="text-slate-700 text-sm font-medium">I agree to the Terms & Conditions.</span>
        </label>
        
        <label className="flex items-start space-x-3 cursor-pointer">
          <input type="checkbox" required className="w-5 h-5 mt-0.5 text-blue-600 rounded border-slate-300 focus:ring-blue-500"
            checked={formData.privacyAccepted} onChange={(e) => setFormData({...formData, privacyAccepted: e.target.checked})} />
          <span className="text-slate-700 text-sm font-medium">I accept the Privacy Policy.</span>
        </label>

        <label className="flex items-start space-x-3 cursor-pointer">
          <input type="checkbox" required className="w-5 h-5 mt-0.5 text-blue-600 rounded border-slate-300 focus:ring-blue-500"
            checked={formData.dataConsent} onChange={(e) => setFormData({...formData, dataConsent: e.target.checked})} />
          <span className="text-slate-700 text-sm font-medium">I consent to IntelliFin processing my financial data to provide AI insights.</span>
        </label>
      </div>
    </div>
  );

  // Requirement Check for Final Step
  const canSubmit = formData.termsAccepted && formData.privacyAccepted && formData.dataConsent;

  return (
    <div className="min-h-screen bg-slate-100 flex items-center justify-center p-6 font-sans">
      <div className="max-w-xl w-full bg-white rounded-2xl shadow-xl overflow-hidden">
        
        {/* Progress Bar */}
        <div className="bg-slate-50 px-8 py-6 border-b border-slate-100">
          <div className="flex items-center justify-between mb-2">
            <span className="text-xs font-bold text-slate-400 uppercase tracking-wider">Step {currentStep} of 4</span>
            <span className="text-xs font-bold text-blue-600">{Math.round((currentStep / 4) * 100)}%</span>
          </div>
          <div className="w-full bg-slate-200 rounded-full h-2">
            <div className="bg-blue-600 h-2 rounded-full transition-all duration-500" style={{ width: `${(currentStep / 4) * 100}%` }}></div>
          </div>
        </div>

        {/* Form Body */}
        <div className="p-8">
          <form onSubmit={currentStep === 4 ? handleSubmit : (e) => { e.preventDefault(); handleNext(); }}>
            
            <div className="min-h-[300px]">
              {currentStep === 1 && renderStep1()}
              {currentStep === 2 && renderStep2()}
              {currentStep === 3 && renderStep3()}
              {currentStep === 4 && renderStep4()}
            </div>

            {/* Navigation Buttons */}
            <div className="flex justify-between items-center mt-8 pt-6 border-t border-slate-100">
              {currentStep > 1 ? (
                <button type="button" onClick={handleBack} className="flex items-center px-6 py-3 text-slate-500 hover:text-slate-800 font-medium transition-colors">
                  <ArrowLeft size={18} className="mr-2" /> Back
                </button>
              ) : <div></div>} 

              {currentStep < 4 ? (
                <button type="submit" className="flex items-center px-8 py-3 bg-blue-600 hover:bg-blue-700 text-white font-bold rounded-xl transition-colors shadow-md">
                  Next <ArrowRight size={18} className="ml-2" />
                </button>
              ) : (
                <button type="submit" disabled={!canSubmit} className="flex items-center px-8 py-3 bg-slate-900 hover:bg-slate-800 disabled:bg-slate-300 disabled:cursor-not-allowed text-white font-bold rounded-xl transition-colors shadow-md">
                  Complete Setup
                </button>
              )}
            </div>

          </form>
        </div>
      </div>
    </div>
  );
};

export default Onboarding;