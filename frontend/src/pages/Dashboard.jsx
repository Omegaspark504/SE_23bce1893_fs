import React, { useState, useEffect } from 'react';
import { Outlet, useNavigate, useLocation } from 'react-router-dom';
import API from '../api/axios';
import { Bell, User } from 'lucide-react';
import Navbar from './Navbar';

const Dashboard = () => {
  const [userData, setUserData] = useState(null);
  const navigate = useNavigate();
  const location = useLocation();

  // 1. Define the fetch function so we can reuse it
  const fetchUser = async () => {
    try {
      const res = await API.get('/auth/me');
      setUserData(res.data);
    } catch (err) {
      localStorage.removeItem('token');
      navigate('/login');
    }
  };

  useEffect(() => {
    fetchUser();
  }, [navigate]);

  const getPageTitle = () => {
    const path = location.pathname.split('/')[1];
    if (!path || path === 'dashboard') return 'Overview';
    if (path === 'ai-advisor') return 'AI Advisor';
    return path.charAt(0).toUpperCase() + path.slice(1);
  };

  return (
    <div className="flex h-screen bg-slate-50 font-sans overflow-hidden">
      <Navbar />
      <main className="flex-1 flex flex-col h-screen overflow-hidden">
        <header className="h-16 bg-white border-b border-slate-200 flex items-center justify-between px-8 shrink-0 z-10">
          <h1 className="text-2xl font-bold text-slate-800">{getPageTitle()}</h1>
          <div className="flex items-center space-x-4">
            <button className="text-slate-500 hover:text-slate-700"><Bell size={20} /></button>
            <div className="flex items-center space-x-2">
              <div className="h-8 w-8 bg-blue-100 rounded-full flex items-center justify-center text-blue-600 font-bold shrink-0">
                {userData ? userData.name.charAt(0).toUpperCase() : <User size={18} />}
              </div>
              <span className="text-sm font-medium text-slate-700">{userData ? userData.name : 'Loading...'}</span>
            </div>
          </div>
        </header>

        <div className="flex-1 overflow-y-auto overflow-x-hidden p-8 pr-6">
          <div className="w-full h-full max-w-full">
            {/* 2. Pass BOTH userData and fetchUser to the children */}
            <Outlet context={{ userData, fetchUser }} />
          </div>
        </div>
      </main>
    </div>
  );
};

export default Dashboard;