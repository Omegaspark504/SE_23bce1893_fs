import React, { useState, useEffect } from 'react';
import { useOutletContext } from 'react-router-dom';
import API from '../api/axios';
import { ArrowUpRight, ArrowDownRight, Bot, Wallet, CreditCard, DollarSign, AlertCircle } from 'lucide-react';
import { LineChart, Line, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, PieChart, Pie, Cell } from 'recharts';

const COLORS = ['#3b82f6', '#10b981', '#f59e0b', '#ef4444', '#8b5cf6', '#64748b'];

const Overview = () => {
  const context = useOutletContext() || {};
  const userData = context.userData || null;

  const [expenses, setExpenses] = useState([]);
  const [loading, setLoading] = useState(true);
  const [forecast, setForecast] = useState(null);

  useEffect(() => {
    const fetchExpenses = async () => {
      try {
        const res = await API.get('/expenses');
        setExpenses(res.data);
      } catch (err) {
        console.error("Failed to fetch expenses", err);
      } finally {
        setLoading(false);
      }
    };
    fetchExpenses();
  }, []);

  useEffect(() => {
    const fetchForecast = async () => {
      try {
        const res = await API.get('/ml/forecast');
        setForecast(res.data);
      } catch (err) {
        console.error("Failed to fetch AI spending forecast", err);
      }
    };
    fetchForecast();
  }, []);

  // --- MATH & CALCULATIONS (FIXED NAMES) ---
  // We ensure we use 'monthlyIncome' to match the User Schema
  const income = Number(userData?.monthlyIncome) || 0;
  const budgetedExpenses = Number(userData?.monthlyExpenses) || 0; 
  
  const actualExpenses = expenses.reduce((sum, exp) => sum + exp.amount, 0);
  const remainingIncome = income - actualExpenses;

  // --- CHART DATA PREPARATION ---
  const trendData = [...expenses]
    .reverse()
    .map(exp => ({
      date: new Date(exp.date).toLocaleDateString('en-US', { month: 'short', day: 'numeric' }),
      amount: exp.amount
    }))
    .slice(-10);

  const categoryData = expenses.reduce((acc, exp) => {
    const existing = acc.find(item => item.name === exp.category);
    if (existing) {
      existing.value += exp.amount;
    } else {
      acc.push({ name: exp.category, value: exp.amount });
    }
    return acc;
  }, []);

  if (loading) {
    return <div className="p-8 text-slate-500 font-medium">Loading your financial insights...</div>;
  }

  return (
    <div className="w-full max-w-full pb-6 animate-in fade-in duration-500">
      
      {/* KPI CARDS */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6 mb-8">
        
        {/* Income Card */}
        <div className="bg-white p-6 rounded-xl border border-slate-200 shadow-sm">
          <div className="flex justify-between items-start mb-1">
            <p className="text-sm font-medium text-slate-500">Monthly Income</p>
            <Wallet size={16} className="text-blue-500" />
          </div>
          <h2 className="text-3xl font-bold text-slate-800">
            ${income.toLocaleString(undefined, {minimumFractionDigits: 2})}
          </h2>
          <p className="text-sm text-slate-400 mt-2">Baseline Earnings</p>
        </div>

        {/* Actual Spending Card */}
        <div className="bg-white p-6 rounded-xl border border-slate-200 shadow-sm">
          <div className="flex justify-between items-start mb-1">
            <p className="text-sm font-medium text-slate-500">Actual Spending</p>
            <CreditCard size={16} className={`${actualExpenses > budgetedExpenses ? 'text-red-500' : 'text-amber-500'}`} />
          </div>
          <h2 className="text-3xl font-bold text-slate-800">
            ${actualExpenses.toLocaleString(undefined, {minimumFractionDigits: 2})}
          </h2>
          <p className="text-sm text-slate-400 mt-2">Target Budget: ${budgetedExpenses.toLocaleString()}</p>
        </div>

        {/* Remaining Cash Card */}
        <div className="bg-white p-6 rounded-xl border border-slate-200 shadow-sm">
          <div className="flex justify-between items-start mb-1">
            <p className="text-sm font-medium text-slate-500">Remaining Balance</p>
            <DollarSign size={16} className={remainingIncome >= 0 ? "text-green-500" : "text-red-500"} />
          </div>
          <h2 className={`text-3xl font-bold ${remainingIncome >= 0 ? "text-slate-800" : "text-red-600"}`}>
            ${remainingIncome.toLocaleString(undefined, {minimumFractionDigits: 2})}
          </h2>
          <p className={`text-sm mt-2 font-medium flex items-center ${remainingIncome >= 0 ? 'text-green-500' : 'text-red-500'}`}>
            {remainingIncome >= 0 ? <ArrowUpRight size={16} className="mr-1"/> : <ArrowDownRight size={16} className="mr-1"/>}
            {income > 0 ? Math.round((remainingIncome / income) * 100) : 0}% available
          </p>
        </div>

        {/* AI Forecast Card */}
        <div className="bg-gradient-to-br from-slate-900 to-slate-800 p-6 rounded-xl border border-slate-700 shadow-sm flex flex-col justify-between">
          <div>
            <p className="text-sm font-medium text-blue-300 mb-1 flex items-center">
              <Bot size={16} className="mr-2" /> AI Spending Forecast
            </p>
            {income === 0 ? (
              <p className="text-sm text-white mt-2 font-medium leading-relaxed">
                Please complete your profile setup to receive financial advice.
              </p>
            ) : !forecast ? (
              <p className="text-sm text-slate-400 mt-2 font-medium leading-relaxed">
                Loading forecast…
              </p>
            ) : (
              <>
                <h2 className="text-2xl font-bold text-white mt-1">
                  ${forecast.nextMonthTotal.toLocaleString(undefined, { minimumFractionDigits: 2 })}
                </h2>
                <p className="text-xs text-slate-400 mb-1">Predicted spend, next 30 days</p>
                <p className="text-sm text-white mt-2 font-medium leading-relaxed">
                  {forecast.nextMonthTotal > budgetedExpenses
                    ? `Trending ${Math.round(((forecast.nextMonthTotal - budgetedExpenses) / (budgetedExpenses || 1)) * 100)}% over your target budget.`
                    : "Trending within your target budget."}
                </p>
              </>
            )}
          </div>
        </div>

      </div>

      {/* CHARTS */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 mb-8">
        <div className="bg-white p-6 rounded-xl border border-slate-200 shadow-sm lg:col-span-2">
          <h3 className="text-lg font-bold text-slate-800 mb-4">Recent Spending Trend</h3>
          <div className="h-64">
            {expenses.length === 0 ? (
               <div className="h-full flex flex-col items-center justify-center text-slate-400">
                <AlertCircle size={32} className="mb-2 opacity-50" />
                <p>No transactions found.</p>
              </div>
            ) : (
              <ResponsiveContainer width="100%" height="100%">
                <LineChart data={trendData}>
                  <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#e2e8f0" />
                  <XAxis dataKey="date" axisLine={false} tickLine={false} tick={{fill: '#64748b', fontSize: 12}} />
                  <YAxis axisLine={false} tickLine={false} tick={{fill: '#64748b', fontSize: 12}} tickFormatter={(val) => `$${val}`} />
                  <Tooltip cursor={{stroke: '#cbd5e1'}} contentStyle={{borderRadius: '8px', border: 'none', boxShadow: '0 4px 6px -1px rgb(0 0 0 / 0.1)'}} />
                  <Line type="monotone" dataKey="amount" stroke="#3b82f6" strokeWidth={3} dot={{r: 4, fill: '#3b82f6', stroke: '#fff'}} />
                </LineChart>
              </ResponsiveContainer>
            )}
          </div>
        </div>

        <div className="bg-white p-6 rounded-xl border border-slate-200 shadow-sm">
          <h3 className="text-lg font-bold text-slate-800 mb-4">Category Breakdown</h3>
          <div className="h-64">
            {expenses.length === 0 ? (
               <div className="h-full flex items-center justify-center text-slate-400 text-sm italic">Add data to view chart</div>
            ) : (
              <ResponsiveContainer width="100%" height="100%">
                <PieChart>
                  <Pie data={categoryData} cx="50%" cy="50%" innerRadius={60} outerRadius={80} paddingAngle={5} dataKey="value">
                    {categoryData.map((entry, index) => <Cell key={`cell-${index}`} fill={COLORS[index % COLORS.length]} />)}
                  </Pie>
                  <Tooltip formatter={(value) => `$${value}`} />
                </PieChart>
              </ResponsiveContainer>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};

export default Overview;