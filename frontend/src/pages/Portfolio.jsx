import React, { useEffect, useState } from 'react';
import axios from 'axios';
import API from '../api/axios';
import { Plus, ArrowUpRight, ArrowDownRight } from 'lucide-react';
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

  const API_KEY = import.meta.env.VITE_ALPHA_VANTAGE_KEY;

  // Delay between API calls to respect rate limits
  const delay = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

  const fetchQuote = async (ticker) => {
    const q = ticker.toUpperCase();
    const url = 'https://www.alphavantage.co/query';
    const params = {
      function: 'GLOBAL_QUOTE',
      symbol: q,
      apikey: API_KEY,
    };

    try {
      const { data } = await axios.get(url, { params });
      
      // Check for API rate limit error
      if (data.Note) {
        console.warn(`Alpha Vantage rate limit: ${data.Note}`);
        throw new Error('API rate limit reached. Please try again in a moment.');
      }

      if (data['Error Message']) {
        console.error(`Alpha Vantage error: ${data['Error Message']}`);
        throw new Error(`Alpha Vantage API Error: ${data['Error Message']}`);
      }

      const quote = data['Global Quote'];
      
      // Better error handling for missing quote
      if (!quote) {
        console.warn(`No Global Quote object returned for ${q}`, data);
        throw new Error(`No quote data available for ${q}`);
      }

      if (!quote['05. price'] || quote['05. price'] === '0.0000' || quote['05. price'] === undefined) {
        console.warn(`Invalid price for ${q}:`, quote);
        throw new Error(`No valid price found for ${q}`);
      }

      return {
        symbol: q,
        price: Number(quote['05. price']),
        name: quote['01. symbol'] || q,
        changePct: quote['10. change percent'] || '0%',
      };
    } catch (err) {
      console.error(`fetchQuote error for ${q}:`, err);
      throw err;
    }
  };

  const fetchHistory = async (ticker) => {
    const q = ticker.toUpperCase();
    const url = 'https://www.alphavantage.co/query';
    
    try {
      // Add delay to respect API rate limits (5 requests per minute)
      await delay(2000);
      
      const params = {
        function: 'TIME_SERIES_DAILY',
        symbol: q,
        outputsize: 'compact', // Get latest 100 data points
        apikey: API_KEY,
        datatype: 'json',
      };

      const { data } = await axios.get(url, { params });

      // Check for API error messages
      if (data['Error Message']) {
        throw new Error(`Alpha Vantage API Error: ${data['Error Message']}`);
      }

      // Check for rate limit message
      if (data.Note) {
        console.warn(`Alpha Vantage rate limit: ${data.Note}`);
        throw new Error('API rate limit reached. Please try again in a moment.');
      }

      // Check if Information message exists (warning)
      if (data.Information) {
        console.warn(`Alpha Vantage info: ${data.Information}`);
      }

      // Extract time series data - the key is "Time Series (Daily)"
      const timeSeries = data['Time Series (Daily)'];
      
      if (!timeSeries || typeof timeSeries !== 'object' || Object.keys(timeSeries).length === 0) {
        console.warn(`No Time Series (Daily) data for ${q}. Response keys:`, Object.keys(data));
        throw new Error(`No historical data available for ${q}. Check symbol and API limits.`);
      }

      // Convert to array, sort by date, and return last 30 days
      const output = Object.entries(timeSeries)
        .sort((a, b) => new Date(a[0]) - new Date(b[0])) // Sort ascending by date
        .slice(-30) // Get last 30 days
        .map(([date, values]) => ({
          date,
          close: Number(values['4. close']),
          open: Number(values['1. open']),
          high: Number(values['2. high']),
          low: Number(values['3. low']),
          volume: Number(values['5. volume']),
        }));

      if (output.length === 0) {
        throw new Error(`No valid daily data points returned for ${q}`);
      }

      console.log(`Successfully fetched ${output.length} days of history for ${q}`);
      return output;
    } catch (err) {
      console.error(`Error fetching history for ${q}:`, err.message);
      throw err;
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
      console.error(`Failed to load chart for ${asset.symbol}:`, err.message);
      setError(`Unable to load chart data for ${asset.symbol}: ${err.message}`);
      setChartData([]); // Clear chart on error
    }
  };

  useEffect(() => {
    loadPortfolio();
  }, []);

  useEffect(() => {
    if (selected) {
      loadChart(selected);
    }
  }, [selected]);

  const addStock = async (e) => {
    e.preventDefault();
    setError('');

    if (!API_KEY) {
      setError('VITE_ALPHA_VANTAGE_KEY is not configured in .env');
      return;
    }

    try {
      setLoading(true);
      const q = symbol.trim().toUpperCase();
      if (!q || !shares || !avgPrice) {
        throw new Error('Please fill all fields');
      }

      // Add delay to respect API rate limits (5 requests/minute = 1 request per 12 seconds)
      await delay(2000);
      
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
    } catch (err) {
      setError(err.message || 'Failed to add stock');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="p-6">
      <div className="flex flex-col md:flex-row justify-between items-start md:items-center mb-6 gap-4">
        <h3 className="text-xl font-bold text-slate-800">Your Holdings</h3>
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