import React, { useState } from 'react';
import { NavLink, useNavigate } from 'react-router-dom';
import { LayoutDashboard, Receipt, PieChart as PieChartIcon, TrendingUp, Bot, LogOut } from 'lucide-react';

const Navbar = () => {
  const [isExpanded, setIsExpanded] = useState(true);
  const navigate = useNavigate();

  const handleLogout = () => {
    localStorage.removeItem('token');
    navigate('/login');
  };

 const navItems = [
    { name: 'Dashboard', path: '/dashboard', end: true, icon: LayoutDashboard },
    { name: 'Expenses', path: '/dashboard/expenses', icon: Receipt },
    { name: 'Portfolio', path: '/dashboard/portfolio', icon: PieChartIcon },
    { name: 'Summary', path: '/dashboard/summary', icon: TrendingUp },
    { name: 'AI Advisor', path: '/dashboard/ai-advisor', icon: Bot },
  ];

  return (
    <aside 
      className={`bg-slate-900 text-slate-300 flex flex-col hidden md:flex h-screen shrink-0 transition-all duration-300 ${
        isExpanded ? 'w-64' : 'w-20'
      }`}
    >
      {/* Logo Area */}
      <div className={`h-16 flex items-center border-b border-slate-800 ${isExpanded ? 'px-6 justify-start' : 'px-0 justify-center'}`}>
        <TrendingUp className="text-blue-500 shrink-0" size={24} />
        {/* Strictly rendering text only when expanded */}
        {isExpanded && (
          <span className="text-white text-lg font-bold tracking-wide ml-2">
            IntelliFin
          </span>
        )}
      </div>
      
      {/* Navigation Links */}
      <nav className="flex-1 px-3 py-6 space-y-2 overflow-y-auto overflow-x-hidden">
        {navItems.map((item) => {
          const Icon = item.icon;
          return (
            <NavLink
              key={item.name}
              to={item.path}
              className={({ isActive }) =>
                `flex items-center py-3 rounded-lg transition-colors ${
                  isActive ? 'bg-blue-600 text-white' : 'hover:bg-slate-800 hover:text-white'
                } ${isExpanded ? 'px-3 justify-start' : 'px-0 justify-center'}`
              }
              title={!isExpanded ? item.name : ""} 
            >
              <Icon size={20} className="shrink-0" />
              {isExpanded && <span className="ml-3">{item.name}</span>}
            </NavLink>
          );
        })}
      </nav>

      {/* Bottom Action Area */}
      <div className="p-4 border-t border-slate-800 flex flex-col gap-2">
        
        {/* New Font Awesome Toggle Button */}
        <button 
          onClick={() => setIsExpanded(!isExpanded)}
          className={`flex items-center py-2 hover:bg-slate-800 hover:text-white rounded-lg transition-colors text-slate-400 ${
            isExpanded ? 'px-3 justify-start' : 'px-0 justify-center'
          }`}
          title={isExpanded ? "Collapse" : "Expand"}
        >
          {/* Using Font Awesome fas classes here */}
          <i className={`fas ${isExpanded ? 'fa-chevron-left' : 'fa-chevron-right'} text-lg w-5 text-center`}></i>
          {isExpanded && <span className="ml-3 font-medium">Collapse</span>}
        </button>

        {/* Logout Button */}
        <button 
          onClick={handleLogout} 
          className={`w-full flex items-center py-2 hover:bg-red-500 hover:text-white rounded-lg transition-colors text-red-400 ${
            isExpanded ? 'px-3 justify-start' : 'px-0 justify-center'
          }`}
          title={!isExpanded ? "Logout" : ""}
        >
          <LogOut size={20} className="shrink-0" />
          {isExpanded && <span className="ml-3 font-medium">Logout</span>}
        </button>
      </div>
    </aside>
  );
};

export default Navbar;