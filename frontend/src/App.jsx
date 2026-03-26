import { BrowserRouter as Router, Routes, Route, Navigate } from 'react-router-dom';

// Pages
import Landing from './pages/Landing.jsx';
import Login from './pages/Login.jsx';
import Register from './pages/Register.jsx';
import Onboarding from './pages/Onboarding.jsx'; // <-- 1. Imported here!
import Dashboard from './pages/Dashboard.jsx';

// Dashboard Sub-pages
import Overview from './pages/Overview.jsx';
import Expenses from './pages/Expenses.jsx';
import Portfolio from './pages/Portfolio.jsx';
import Summary from './pages/Summary.jsx';
import AIAdvisor from './pages/AIAdvisor.jsx';


function App() {
  return (
    <Router>
      <Routes>
        {/* Public Routes */}
        <Route path="/" element={<Landing />} />
        <Route path="/login" element={<Login />} />
        <Route path="/register" element={<Register />} />
        
        {/* THE SETUP ROUTE */}
        <Route path="/setup" element={<Onboarding />} />
        
        {/* Protected Dashboard Routes */}
        <Route path="/dashboard" element={<Dashboard />}>
          <Route index element={<Overview />} />
          <Route path="expenses" element={<Expenses />} />
          <Route path="portfolio" element={<Portfolio />} />
          <Route path="summary" element={<Summary />} />
          <Route path="ai-advisor" element={<AIAdvisor />} />
        </Route>

        {/* Catch invalid URLs and redirect to home */}
        <Route path="*" element={<Navigate to="/" replace />} />
      </Routes>
    </Router>
  );
}

export default App;