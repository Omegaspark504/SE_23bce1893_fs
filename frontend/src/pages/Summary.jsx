import React, { useEffect, useState } from 'react';
import API from '../api/axios';
import { TrendingUp, DollarSign, PieChart, Target } from 'lucide-react';

const Summary = () => {
  const [summary, setSummary] = useState('');
  const [suggestions, setSuggestions] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    const fetchSummary = async () => {
      try {
        const token = localStorage.getItem('token');
        if (!token) {
          setError('You are not logged in.');
          return;
        }

        const { data } = await API.get('/ai/summary');
        setSummary(data.summary);
        setSuggestions(data.suggestions || []);
      } catch (err) {
        console.error('SUMMARY_FETCH_ERROR:', err);
        setError('Unable to load financial summary.');
      } finally {
        setLoading(false);
      }
    };

    fetchSummary();
  }, []);

  if (loading) {
    return (
      <div className="p-6">
        <div className="text-center">
          <p className="text-slate-500">Generating your financial summary...</p>
        </div>
      </div>
    );
  }

  if (error) {
    return (
      <div className="p-6">
        <div className="text-center">
          <p className="text-red-600">{error}</p>
        </div>
      </div>
    );
  }

  return (
    <div className="p-6">
      <div className="mb-6">
        <h3 className="text-xl font-bold text-slate-800">Financial Summary</h3>
        <p className="text-sm text-slate-500">AI-generated overview of your finances</p>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-6 mb-6">
        <div className="bg-white p-6 rounded-xl border border-slate-200 shadow-sm">
          <div className="flex items-center mb-4">
            <PieChart className="text-blue-600 mr-2" size={24} />
            <h4 className="text-lg font-semibold">Overview</h4>
          </div>
          <p className="text-slate-700">{summary}</p>
        </div>

        <div className="bg-white p-6 rounded-xl border border-slate-200 shadow-sm">
          <div className="flex items-center mb-4">
            <Target className="text-green-600 mr-2" size={24} />
            <h4 className="text-lg font-semibold">Suggestions</h4>
          </div>
          <ul className="space-y-2">
            {suggestions.map((suggestion, idx) => (
              <li key={idx} className="flex items-start">
                <span className="text-green-600 mr-2">•</span>
                <span className="text-slate-700">{suggestion}</span>
              </li>
            ))}
          </ul>
        </div>
      </div>

      <div className="bg-white p-6 rounded-xl border border-slate-200 shadow-sm">
        <div className="flex items-center mb-4">
          <TrendingUp className="text-purple-600 mr-2" size={24} />
          <h4 className="text-lg font-semibold">Key Metrics</h4>
        </div>
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          <div className="text-center">
            <DollarSign className="mx-auto text-blue-600 mb-2" size={32} />
            <p className="text-sm text-slate-500">Income</p>
            <p className="text-xl font-bold text-slate-800">$5,000</p>
          </div>
          <div className="text-center">
            <DollarSign className="mx-auto text-red-600 mb-2" size={32} />
            <p className="text-sm text-slate-500">Expenses</p>
            <p className="text-xl font-bold text-slate-800">$3,000</p>
          </div>
          <div className="text-center">
            <TrendingUp className="mx-auto text-green-600 mb-2" size={32} />
            <p className="text-sm text-slate-500">Savings</p>
            <p className="text-xl font-bold text-slate-800">$2,000</p>
          </div>
        </div>
      </div>
    </div>
  );
};

export default Summary;