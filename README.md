# IntelliFin

An AI/ML-driven personal finance and investment management platform. It unifies expense tracking, portfolio monitoring, market data, and machine-learning-driven insights in one place, so users can see the relationship between spending behavior, savings capacity, and investment performance instead of juggling separate budgeting and investing apps.

## Features

- **Expense tracking** — log transactions by category, see spending trends and category breakdowns
- **Portfolio monitoring** — track equity holdings (shares, average price, current price) and performance
- **Market data** — live quotes and historical daily price charts (via Alpha Vantage, proxied server-side)
- **AI financial advisor** — chat-based financial guidance and an auto-generated financial summary, powered by Groq (Llama 3.3)
- **Machine learning, trained locally, no external ML service required:**
  - **Expense auto-categorization** — suggests a category as you type a transaction description
  - **Spending forecast** — predicts next-week/next-month spend from your transaction history
  - **Portfolio risk scoring** — classifies a portfolio as Low/Medium/High risk from its concentration and volatility
  - **Stock trend prediction** — estimates next-session up/down probability from technical indicators

## Tech stack

| Layer | Stack |
|---|---|
| Frontend | React 19, Vite, Tailwind CSS, React Router, Recharts, Axios |
| Backend | Node.js, Express 5, MongoDB (Mongoose), JWT auth |
| AI chat | Groq SDK (Llama 3.3 70B) |
| Machine learning | Pure JS — `ml-random-forest` + a custom gradient boosting implementation on `ml-cart` decision trees (see below) |
| Market data | Alpha Vantage API |

## Machine learning architecture

All four ML features are trained and run entirely in Node — there is no Python service and no external ML API call at inference time.

### Models used, honestly

- **RandomForest** (`ml-random-forest`) is used for the two classification tasks: expense categorization and portfolio risk scoring. This is a real, off-the-shelf Random Forest implementation.
- There is no actively maintained package that can *train* real XGBoost models in pure JavaScript (`xgboost`/`ml-xgboost` on npm are unmaintained since 2017/2018, and the former only runs pre-trained native models). So for the two tasks that call for boosted trees — spending forecast and stock trend prediction — this project implements its own **Gradient Boosting Machine** (`backend/ml/gbm.js`) on top of `ml-cart` regression trees: each boosting round fits a tree to the current residual (regression) or the gradient of the log-loss (classification) and adds a learning-rate-scaled correction. That is algorithmically what XGBoost is (boosted decision trees), just without XGBoost's specific engineering (histogram binning, regularization terms, sparsity-aware splits). It's labeled "GBM" in the code, not "XGBoost", to keep that distinction honest.

### Training data

Models train on synthetic data generated locally (`backend/ml/seed/`), since a fresh install has no real transaction/portfolio history to learn from:

- `generateExpenseSeed.js` — synthetic (merchant, amount, category) rows from per-category merchant templates, plus longer per-synthetic-user daily spending series for forecasting
- `generatePortfolioSeed.js` — synthetic portfolios with controlled concentration/volatility, labeled by a calibrated risk formula
- `generatePriceSeed.js` — synthetic random-walk price series with regime shifts, for trend labeling
- `datasetLoader.js` — a soft dependency that attempts to pull in a public transaction-categorization dataset to supplement the synthetic data; if none is found or none maps cleanly onto this app's categories, it logs a warning and training proceeds synthetic-only (this is the current state — see console output of `train:all`)

Trained model artifacts are committed under `backend/ml/artifacts/*.json` so the app works immediately after `npm install`, with no mandatory training step. Retrain anytime with:

```bash
cd backend
npm run train:all          # all four models
npm run train:categorizer  # or individually
npm run train:forecast
npm run train:risk
npm run train:trend
```

### Model quality (measured on held-out synthetic test data)

| Model | Metric | Result |
|---|---|---|
| Expense categorizer | Macro F1 | 0.878 |
| Portfolio risk scoring | Macro F1 | 0.909 |
| Spending forecast | MAE | ~$13–17 |
| Stock trend prediction | Accuracy | ~0.52 |

The trend model sitting near 50% is expected, not a bug: next-session price direction from technical indicators alone is close to unpredictable, which is exactly what you'd expect from a random-walk-like series. The UI labels this prediction "statistical estimate, not financial advice" rather than overselling it.

## Project structure

```
backend/
  controllers/       auth, AI chat, and ML inference controllers
  ml/
    gbm.js            custom Gradient Boosting Machine
    features/         feature engineering (text vectorizer, technical indicators, time-series, portfolio features)
    seed/             synthetic training data generators + public dataset loader
    train/            one training script per model + trainAll.js
    artifacts/        trained model JSON (committed)
  models/             Mongoose schemas (User, Expense)
  routes/             Express routes (auth, ai, expenses, portfolio, ml, market)
  services/           marketDataService.js (server-side Alpha Vantage client + cache)
frontend/
  src/pages/          Landing, Login/Register, Dashboard, Overview, Expenses, Portfolio, Market, AI Advisor
  src/api/axios.js     API client (JWT auto-attached)
```

## Getting started

### Prerequisites

- Node.js 18+
- A MongoDB connection (e.g. a free [MongoDB Atlas](https://www.mongodb.com/cloud/atlas) cluster)
- A free [Groq API key](https://console.groq.com/) (for the AI chat advisor)
- A free [Alpha Vantage API key](https://www.alphavantage.co/support/#api-key) (for live market data)

### Install

```bash
cd backend && npm install
cd ../frontend && npm install
```

### Configure environment

```bash
cd backend
cp .env.example .env
# then fill in MONGO_URI, JWT_SECRET, GROQ_API_KEY, GROQ_MODEL, ALPHA_VANTAGE_KEY
```

The Alpha Vantage key only needs to live in the backend `.env` — the frontend never talks to Alpha Vantage directly, it goes through `/api/market/*`, which keeps the key off the client.

### Run

```bash
cd backend && npm run dev     # http://localhost:5000
cd frontend && npm run dev    # http://localhost:5173
```

> **macOS note:** port 5000 is also used by macOS's AirPlay Receiver (Control Center) by default. If the backend seems to start but every request 403s with an `AirTunes` server header, either disable AirPlay Receiver (System Settings → General → AirDrop & Handoff) or set a different `PORT` in `backend/.env` and update the `baseURL` in `frontend/src/api/axios.js` to match.

## API reference

| Route | Method | Auth | Description |
|---|---|---|---|
| `/api/auth/*` | — | — | Register, login |
| `/api/expenses` | GET/POST/DELETE | ✓ | CRUD for transactions |
| `/api/portfolio` | GET/POST | ✓ | View/add portfolio holdings |
| `/api/ai/chat` | POST | ✓ | AI financial advisor chat |
| `/api/ai/summary` | GET | ✓ | AI-generated financial summary |
| `/api/ml/categorize` | POST | — | Suggest a category for `{ description, amount }` |
| `/api/ml/forecast` | GET | ✓ | Predicted next-week/next-month spend |
| `/api/ml/portfolio-risk` | GET | ✓ | Risk classification for the signed-in user's portfolio |
| `/api/ml/trend/:symbol` | GET | ✓ | Next-session up/down prediction for a symbol |
| `/api/market/quote/:symbol` | GET | ✓ | Current quote (proxied) |
| `/api/market/history/:symbol` | GET | ✓ | Daily OHLCV history (proxied) |
