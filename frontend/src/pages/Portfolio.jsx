import React, { useEffect, useState } from 'react';
import API from '../api/axios';
import { Plus, ArrowUpRight, ArrowDownRight, ShieldAlert } from 'lucide-react';
import {
  ResponsiveContainer,
  LineChart,
  BarChart,
  Bar,
  Line,
  CartesianGrid,
  XAxis,
  YAxis,
  Tooltip,
} from 'recharts';

const getChange = (currentPrice, avgPrice) => {
  const diff = currentPrice - avgPrice;
  const pct = (diff / avgPrice) * 100;
  return {
    isUp: diff >= 0,
    change: `${diff >= 0 ? '+' : '-'}${Math.abs(pct).toFixed(2)}%`,
  };
};

const Portfolio = () => {
  const [portfolio, setPortfolio] = useState([]);
  const [selected, setSelected] = useState(null);
  const [chartData, setChartData] = useState([]);
  const [symbol, setSymbol] = useState('');
  const [shares, setShares] = useState('');
  const [avgPrice, setAvgPrice] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [risk, setRisk] = useState(null);

  // Quotes/history are proxied through the backend (backend/routes/marketRoutes.js),
  // which holds the Alpha Vantage key server-side and caches responses to
  // respect the free-tier rate limit.
  const fetchQuote = async (ticker) => {
    const q = ticker.toUpperCase();
    const { data } = await API.get(`/market/quote/${q}`);
    return {
      symbol: data.symbol,
      price: data.price,
      name: data.symbol,
      changePct: `${data.changePercent}%`,
    };
  };

  const fetchHistory = async (ticker) => {
    const q = ticker.toUpperCase();
    const { data } = await API.get(`/market/history/${q}`);
    return data.slice(-30);
  };

  const fetchRisk = async () => {
    try {
      const { data } = await API.get('/ml/portfolio-risk');
      setRisk(data);
    } catch (err) {
      console.error('Failed to fetch portfolio risk score', err);
    }
  };

  const loadPortfolio = async () => {
    try {
      const token = localStorage.getItem('token');
      if (!token) {
        setError('You are not logged in. Please log in to view portfolio.');
        return;
      }

      const { data } = await API.get('/portfolio');
      const portfolioData = Array.isArray(data)
        ? data
        : data?.portfolio || [];
      setPortfolio(portfolioData);
      if (Array.isArray(portfolioData) && portfolioData.length) {
        setSelected(portfolioData[0]);
      }
    } catch (err) {
      console.error('PORTFOLIO_FETCH_ERROR:', err);
      setError('Unable to load portfolio.');
    }
  };

  const loadChart = async (asset) => {
    try {
      setChartData([]); // Clear previous data
      const history = await fetchHistory(asset.symbol);
      setChartData(history);
    } catch (err) {
      const message = err.response?.data?.message || err.message;
      console.error(`Failed to load chart for ${asset.symbol}:`, message);
      setError(`Unable to load chart data for ${asset.symbol}: ${message}`);
      setChartData([]); // Clear chart on error
    }
  };

  useEffect(() => {
    loadPortfolio();
    fetchRisk();
  }, []);

  useEffect(() => {
    if (selected) {
      loadChart(selected);
    }
  }, [selected]);

  const addStock = async (e) => {
    e.preventDefault();
    setError('');

    try {
      setLoading(true);
      const q = symbol.trim().toUpperCase();
      if (!q || !shares || !avgPrice) {
        throw new Error('Please fill all fields');
      }

      const quote = await fetchQuote(q);
      const parsedShares = Number(shares);
      const parsedAvg = Number(avgPrice);
      if (Number.isNaN(parsedShares) || Number.isNaN(parsedAvg)) {
        throw new Error('Shares and avg price must be numbers');
      }

      const payload = {
        symbol: q,
        companyName: quote.name,
        shares: parsedShares,
        avgPrice: parsedAvg,
        currentPrice: quote.price,
      };

      const response = await API.post('/portfolio', payload);
      const portfolioData = Array.isArray(response.data)
        ? response.data
        : response.data?.portfolio || [];
      setPortfolio(portfolioData);

      const savedAsset = portfolioData.find((item) => item.symbol === q);
      if (savedAsset) {
        setSelected(savedAsset);
      }

      setSymbol('');
      setShares('');
      setAvgPrice('');
      fetchRisk();
    } catch (err) {
      setError(err.response?.data?.message || err.message || 'Failed to add stock');
    } finally {
      setLoading(false);
    }
  };

  const riskStyles = {
    Low: 'bg-green-100 text-green-700',
    Medium: 'bg-amber-100 text-amber-700',
    High: 'bg-red-100 text-red-700',
  };

  return (
    <div className="p-6">
      <div className="flex flex-col md:flex-row justify-between items-start md:items-center mb-6 gap-4">
        <div className="flex items-center gap-3">
          <h3 className="text-xl font-bold text-slate-800">Your Holdings</h3>
          {risk?.riskLevel && (
            <span className={`flex items-center px-3 py-1 rounded-full text-xs font-bold ${riskStyles[risk.riskLevel]}`}>
              <ShieldAlert size={13} className="mr-1" />
              {risk.riskLevel} Risk
            </span>
          )}
        </div>
        <button className="flex items-center px-4 py-2 bg-slate-900 text-white rounded-lg hover:bg-slate-800 transition-colors">
          <Plus size={16} className="mr-2" /> Add Asset
        </button>
      </div>

      <form className="bg-white p-4 rounded-xl border border-slate-200 shadow-sm mb-6" onSubmit={addStock}>
        <div className="grid md:grid-cols-4 gap-3">
          <input
            className="border p-2 rounded"
            type="text"
            placeholder="Symbol (e.g. AAPL)"
            value={symbol}
            onChange={(e) => setSymbol(e.target.value)}
          />
          <input
            className="border p-2 rounded"
            type="number"
            step="0.01"
            placeholder="Avg Price"
            value={avgPrice}
            onChange={(e) => setAvgPrice(e.target.value)}
          />
          <input
            className="border p-2 rounded"
            type="number"
            placeholder="Shares"
            value={shares}
            onChange={(e) => setShares(e.target.value)}
          />
          <button
            className="bg-slate-900 text-white px-4 py-2 rounded hover:bg-slate-800"
            type="submit"
            disabled={loading}
          >
            {loading ? 'Adding...' : 'Add Stock'}
          </button>
        </div>
        {error && <p className="text-red-600 text-sm mt-2">{error}</p>}
      </form>


      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
        {portfolio.map((asset) => {
          const stat = getChange(asset.currentPrice, asset.avgPrice);
          return (
            <div
              key={asset.symbol}
              onClick={() => setSelected(asset)}
              className={`bg-white p-6 rounded-xl border border-slate-200 shadow-sm cursor-pointer ${selected?.symbol === asset.symbol ? 'ring-2 ring-blue-400' : ''}`}
            >
              <div className="flex justify-between items-start mb-4">
                <div>
                  <h4 className="text-xl font-bold text-slate-800">{asset.symbol}</h4>
                  <p className="text-sm text-slate-500">{asset.name}</p>
                </div>
                <div className={`px-2 py-1 rounded text-sm font-bold flex items-center ${stat.isUp ? 'bg-green-100 text-green-700' : 'bg-red-100 text-red-700'}`}>
                  {stat.isUp ? <ArrowUpRight size={14} className="mr-1" /> : <ArrowDownRight size={14} className="mr-1" />}
                  {stat.change}
                </div>
              </div>
              <div className="mt-4 pt-4 border-t border-slate-100 flex justify-between">
                <div>
                  <p className="text-xs text-slate-500">Shares</p>
                  <p className="font-semibold text-slate-800">{asset.shares}</p>
                </div>
                <div>
                  <p className="text-xs text-slate-500">Avg Price</p>
                  <p className="font-semibold text-slate-800">${asset.avgPrice.toFixed(2)}</p>
                </div>
                <div className="text-right">
                  <p className="text-xs text-slate-500">Current</p>
                  <p className="font-semibold text-slate-800">${asset.currentPrice.toFixed(2)}</p>
                </div>
              </div>
            </div>
          );
        })}
      </div>

      {selected && (
        <div className="bg-white p-6 rounded-xl border border-slate-200 shadow-sm mt-6">
          <div className="mb-4">
            <h4 className="text-xl font-bold">{selected.symbol} Chart</h4>
            <p className="text-sm text-slate-500">Showing last 30 trading days</p>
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

export default Portfolio;