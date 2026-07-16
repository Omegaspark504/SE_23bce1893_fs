import React, { useState, useEffect } from 'react';
import API from '../api/axios';
import { TrendingUp, TrendingDown, Search, Plus, Sparkles } from 'lucide-react';
import {
  ResponsiveContainer,
  LineChart,
  Line,
  CartesianGrid,
  XAxis,
  YAxis,
  Tooltip,
} from 'recharts';

const Market = () => {
  const [activeTab, setActiveTab] = useState('stocks');
  const [searchTerm, setSearchTerm] = useState('');
  const [assets, setAssets] = useState([]);
  const [selected, setSelected] = useState(null);
  const [chartData, setChartData] = useState([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [trend, setTrend] = useState(null);

  // Quotes/history/trend are proxied through the backend (backend/routes/marketRoutes.js
  // and mlRoutes.js), which holds the Alpha Vantage key server-side and caches responses.
  const fetchQuote = async (ticker) => {
    const q = ticker.toUpperCase();
    const { data } = await API.get(`/market/quote/${q}`);
    return {
      symbol: data.symbol,
      name: data.symbol,
      price: data.price,
      change: data.changePercent,
      type: 'stocks',
    };
  };

  const fetchHistory = async (ticker) => {
    const q = ticker.toUpperCase();
    const { data } = await API.get(`/market/history/${q}`);
    return data.slice(-30);
  };

  const fetchTrend = async (ticker) => {
    try {
      const { data } = await API.get(`/ml/trend/${ticker.toUpperCase()}`);
      setTrend(data);
    } catch (err) {
      console.error('Failed to fetch trend prediction', err);
      setTrend(null);
    }
  };

  const loadChart = async (asset) => {
    try {
      const history = await fetchHistory(asset.symbol);
      setChartData(history);
    } catch (err) {
      console.error(err);
      setChartData([]);
    }
  };

  useEffect(() => {
    if (selected) {
      loadChart(selected);
      fetchTrend(selected.symbol);
    }
  }, [selected]);

  const searchStock = async (e) => {
    e.preventDefault();
    setError('');

    try {
      setLoading(true);
      const quote = await fetchQuote(searchTerm);
      setAssets([quote]);
      setSelected(quote);
    } catch (err) {
      setError(err.response?.data?.message || err.message || 'Failed to fetch stock data');
    } finally {
      setLoading(false);
    }
  };

  const addToPortfolio = async (asset) => {
    try {
      const payload = {
        symbol: asset.symbol,
        companyName: asset.name,
        shares: 1, // Default to 1 share, can be adjusted
        avgPrice: asset.price,
        currentPrice: asset.price,
      };
      await API.post('/portfolio', payload);
      alert('Added to portfolio!');
    } catch (err) {
      console.error('Failed to add to portfolio:', err);
      alert('Failed to add to portfolio');
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex justify-between items-center">
        <form onSubmit={searchStock} className="relative w-64">
          <Search className="absolute left-3 top-2.5 text-slate-400" size={18} />
          <input
            type="text"
            placeholder="Search stock symbol..."
            className="w-full pl-10 pr-4 py-2 border rounded-lg outline-none focus:ring-2 focus:ring-blue-500"
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
          />
        </form>
        <div className="flex bg-slate-100 p-1 rounded-lg">
          {['stocks', 'crypto'].map(tab => (
            <button key={tab} onClick={() => setActiveTab(tab)} className={`px-4 py-1.5 rounded-md text-sm capitalize ${activeTab === tab ? 'bg-white shadow-sm text-blue-600' : 'text-slate-500'}`}>{tab}</button>
          ))}
        </div>
      </div>

      {error && <p className="text-red-600 text-sm">{error}</p>}

      <div className="bg-white rounded-xl border overflow-hidden">
        <table className="w-full text-left">
          <thead className="bg-slate-50 border-b">
            <tr>
              <th className="px-6 py-4 text-xs font-bold text-slate-500 uppercase">Asset</th>
              <th className="px-6 py-4 text-xs font-bold text-slate-500 uppercase">Price</th>
              <th className="px-6 py-4 text-xs font-bold text-slate-500 uppercase">24h Change</th>
              <th className="px-6 py-4 text-right pr-6">Action</th>
            </tr>
          </thead>
          <tbody className="divide-y">
            {assets.filter(a => a.type === activeTab).map(asset => (
              <tr key={asset.symbol} className="hover:bg-slate-50">
                <td className="px-6 py-4">
                  <strong>{asset.symbol}</strong><br/>
                  <span className="text-xs text-slate-500">{asset.name}</span>
                </td>
                <td className="px-6 py-4 font-medium">${asset.price.toLocaleString()}</td>
                <td className={`px-6 py-4 font-medium ${asset.change >= 0 ? 'text-green-600' : 'text-red-600'}`}>
                  {asset.change >= 0 ? <TrendingUp size={14} className="inline mr-1"/> : <TrendingDown size={14} className="inline mr-1"/>}
                  {Math.abs(asset.change)}%
                </td>
                <td className="px-6 py-4 text-right pr-6">
                  <button
                    onClick={() => setSelected(asset)}
                    className="bg-blue-600 text-white px-3 py-1 rounded-md text-sm mr-2"
                  >
                    View Chart
                  </button>
                  <button
                    onClick={() => addToPortfolio(asset)}
                    className="bg-green-600 text-white px-3 py-1 rounded-md text-sm"
                  >
                    <Plus size={14} className="inline mr-1" /> Add to Portfolio
                  </button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      {selected && (
        <div className="bg-white p-6 rounded-xl border border-slate-200 shadow-sm">
          <div className="mb-4 flex items-start justify-between">
            <div>
              <h4 className="text-xl font-bold">{selected.symbol} Chart</h4>
              <p className="text-sm text-slate-500">Showing last 30 trading days</p>
            </div>
            {trend && (
              <div className="text-right">
                <span className={`inline-flex items-center px-3 py-1 rounded-full text-xs font-bold ${
                  trend.direction === 'up' ? 'bg-green-100 text-green-700' : 'bg-red-100 text-red-700'
                }`}>
                  {trend.direction === 'up' ? <TrendingUp size={13} className="mr-1" /> : <TrendingDown size={13} className="mr-1" />}
                  {trend.direction === 'up' ? 'Up' : 'Down'} next session ({Math.round(trend.probability * 100)}%)
                </span>
                <p className="text-[11px] text-slate-400 mt-1 flex items-center justify-end">
                  <Sparkles size={11} className="mr-1" /> Statistical estimate, not financial advice
                </p>
              </div>
            )}
          </div>
          {chartData.length ? (
            <ResponsiveContainer width="100%" height={350}>
              <LineChart data={chartData}>
                <CartesianGrid strokeDasharray="3 3" />
                <XAxis dataKey="date" tick={{ fontSize: 12 }} />
                <YAxis domain={['dataMin', 'dataMax']} tick={{ fontSize: 12 }} />
                <Tooltip />
                <Line type="monotone" dataKey="close" stroke="#3b82f6" strokeWidth={2} dot={false} />
              </LineChart>
            </ResponsiveContainer>
          ) : (
            <p className="text-slate-500">Loading historical chart data…</p>
          )}
        </div>
      )}
    </div>
  );
};

export default Market;