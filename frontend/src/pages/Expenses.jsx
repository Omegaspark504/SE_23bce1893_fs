import React, { useState, useEffect, useRef } from 'react';
import API from '../api/axios';

import { Plus, Trash2, X, Sparkles } from 'lucide-react';

const Expenses = () => {
  const [expenses, setExpenses] = useState([]);
  const [isFormOpen, setIsFormOpen] = useState(false);
  const [formData, setFormData] = useState({ description: '', category: 'Groceries', amount: '', date: '' });
  const [aiSuggestion, setAiSuggestion] = useState(null);
  const suggestionTimer = useRef(null);
  const categoryManuallySet = useRef(false);

  // 1. Fetch Expenses on Load
  useEffect(() => {
    fetchExpenses();
  }, []);

  const fetchExpenses = async () => {
    try {
      const res = await API.get('/expenses');
      setExpenses(res.data);
    } catch (err) {
      console.error("Error fetching expenses", err);
    }
  };

  // Debounced AI category suggestion as the description is typed
  useEffect(() => {
    if (categoryManuallySet.current || !formData.description.trim()) {
      setAiSuggestion(null);
      return undefined;
    }

    clearTimeout(suggestionTimer.current);
    suggestionTimer.current = setTimeout(async () => {
      try {
        const res = await API.post('/ml/categorize', {
          description: formData.description,
          amount: Number(formData.amount) || 0,
        });
        setAiSuggestion(res.data);
        setFormData((prev) => ({ ...prev, category: res.data.category }));
      } catch (err) {
        console.error("Error getting AI category suggestion", err);
      }
    }, 500);

    return () => clearTimeout(suggestionTimer.current);
  }, [formData.description, formData.amount]);

  // 2. Handle Form Submission
const handleSubmit = async (e) => {
    e.preventDefault();
    try {
      // Force the amount to be a number just in case Mongoose is rejecting a string
      const payload = {
        ...formData,
        amount: Number(formData.amount) 
      };

      await API.post('/expenses', payload);
      setFormData({ description: '', category: 'Groceries', amount: '', date: '' });
      categoryManuallySet.current = false;
      setAiSuggestion(null);
      setIsFormOpen(false);
      fetchExpenses();
    } catch (err) {
      console.error("Full error:", err);
      // This will pop up an alert box telling us exactly what the backend didn't like!
      alert(err.response?.data?.message || "Cannot connect to server!");
    }
  };

  // 3. Handle Deletion
  const handleDelete = async (id) => {
    try {
      await API.delete(`/expenses/${id}`);
      setExpenses(expenses.filter(exp => exp._id !== id)); // Remove from UI instantly
    } catch (err) {
      console.error("Error deleting expense", err);
    }
  };

  return (
    <div className="w-full h-full bg-white rounded-xl border border-slate-200 shadow-sm flex flex-col overflow-hidden">
      
      {/* HEADER */}
      <div className="p-6 border-b border-slate-200 flex justify-between items-center shrink-0">
        <h3 className="text-lg font-bold text-slate-800">Recent Transactions</h3>
        <button 
          onClick={() => setIsFormOpen(!isFormOpen)}
          className="flex items-center px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition-colors"
        >
          {isFormOpen ? <X size={16} className="mr-2" /> : <Plus size={16} className="mr-2" />}
          {isFormOpen ? 'Cancel' : 'Add Expense'}
        </button>
      </div>

      {/* ADD EXPENSE FORM (Conditionally Rendered) */}
      {isFormOpen && (
        <div className="p-6 bg-slate-50 border-b border-slate-200 shrink-0">
          <form onSubmit={handleSubmit} className="flex flex-col md:flex-row gap-4">
            <input 
              type="date" required
              value={formData.date} onChange={(e) => setFormData({...formData, date: e.target.value})}
              className="px-4 py-2 border border-slate-300 rounded-lg focus:outline-none focus:border-blue-500"
            />
            <input 
              type="text" placeholder="Description (e.g. Whole Foods)" required
              value={formData.description} onChange={(e) => setFormData({...formData, description: e.target.value})}
              className="flex-1 px-4 py-2 border border-slate-300 rounded-lg focus:outline-none focus:border-blue-500"
            />
            <div className="flex flex-col">
              <select
                value={formData.category}
                onChange={(e) => {
                  categoryManuallySet.current = true;
                  setAiSuggestion(null);
                  setFormData({ ...formData, category: e.target.value });
                }}
                className="px-4 py-2 border border-slate-300 rounded-lg focus:outline-none focus:border-blue-500 bg-white"
              >
                <option value="Groceries">Groceries</option>
                <option value="Transport">Transport</option>
                <option value="Housing">Housing</option>
                <option value="Entertainment">Entertainment</option>
                <option value="Utilities">Utilities</option>
                <option value="Other">Other</option>
              </select>
              {aiSuggestion && (
                <span className="mt-1 text-xs text-blue-600 flex items-center">
                  <Sparkles size={12} className="mr-1" />
                  AI suggested ({Math.round(aiSuggestion.confidence * 100)}%)
                </span>
              )}
            </div>
            <input
              type="number" placeholder="Amount ($)" step="0.01" required
              value={formData.amount} onChange={(e) => setFormData({...formData, amount: e.target.value})}
              className="w-32 px-4 py-2 border border-slate-300 rounded-lg focus:outline-none focus:border-blue-500"
            />
            <button type="submit" className="px-6 py-2 bg-slate-900 text-white font-bold rounded-lg hover:bg-slate-800">
              Save
            </button>
          </form>
        </div>
      )}

      {/* DATA TABLE */}
      <div className="flex-1 overflow-auto">
        <table className="w-full text-left border-collapse">
          <thead>
            <tr className="bg-slate-50 text-slate-500 text-sm border-b border-slate-200 sticky top-0 z-10">
              <th className="p-4 font-medium">Date</th>
              <th className="p-4 font-medium">Description</th>
              <th className="p-4 font-medium">Category</th>
              <th className="p-4 font-medium">Amount</th>
              <th className="p-4 font-medium text-right">Actions</th>
            </tr>
          </thead>
          <tbody>
            {expenses.length === 0 ? (
              <tr>
                <td colSpan="5" className="p-8 text-center text-slate-500">No expenses found. Add one above!</td>
              </tr>
            ) : (
              expenses.map((exp) => (
                <tr key={exp._id} className="border-b border-slate-100 hover:bg-slate-50 transition-colors">
                  {/* Format the MongoDB date string into a readable format */}
                  <td className="p-4 text-slate-600">{new Date(exp.date).toLocaleDateString()}</td>
                  <td className="p-4 text-slate-800 font-medium">{exp.description}</td>
                  <td className="p-4">
                    <span className="px-3 py-1 bg-slate-200 text-slate-700 rounded-full text-xs font-medium">{exp.category}</span>
                  </td>
                  <td className="p-4 text-slate-800 font-bold">${exp.amount.toFixed(2)}</td>
                  <td className="p-4 text-right">
                    <button onClick={() => handleDelete(exp._id)} className="text-red-400 hover:text-red-600 transition-colors">
                      <Trash2 size={18} />
                    </button>
                  </td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
};

export default Expenses;