import React from 'react';
import { Link } from 'react-router-dom';
import { TrendingUp, PieChart, Bot, ShieldCheck, Mail, Phone, MapPin, ArrowRight } from 'lucide-react';

const Landing = () => {
  return (
    <div className="min-h-screen bg-slate-50 font-sans overflow-x-hidden">
      
      {/* --- NAVIGATION BAR --- */}
      <nav className="w-full bg-white/80 backdrop-blur-md border-b border-slate-200 fixed top-0 z-50">
        <div className="max-w-7xl mx-auto px-6 h-16 flex items-center justify-between">
          <div className="flex items-center text-slate-900">
            <TrendingUp className="text-blue-600 mr-2" size={28} />
            <span className="text-xl font-bold tracking-wide">IntelliFin</span>
          </div>
          <div className="flex items-center space-x-4">
            <Link to="/login" className="text-slate-600 hover:text-slate-900 font-medium transition-colors">
              Log in
            </Link>
            <Link to="/register" className="bg-blue-600 hover:bg-blue-700 text-white px-5 py-2 rounded-lg font-medium transition-colors">
              Get Started
            </Link>
          </div>
        </div>
      </nav>

      {/* --- HERO SECTION --- */}
      <section className="pt-32 pb-20 px-6 max-w-7xl mx-auto text-center">
        <h1 className="text-5xl md:text-6xl font-extrabold text-slate-900 tracking-tight mb-6">
          Master Your Wealth with <span className="text-blue-600">Intelligent Insights</span>
        </h1>
        <p className="text-xl text-slate-600 max-w-2xl mx-auto mb-10 leading-relaxed">
          The ultimate personal finance dashboard. Track expenses, manage your investment portfolio, and get real-time AI-driven financial advice all in one place.
        </p>
        <div className="flex flex-col sm:flex-row items-center justify-center gap-4">
          <Link to="/register" className="w-full sm:w-auto flex items-center justify-center bg-slate-900 hover:bg-slate-800 text-white px-8 py-4 rounded-xl font-bold text-lg transition-colors">
            Start for free <ArrowRight className="ml-2" size={20} />
          </Link>
          <Link to="/login" className="w-full sm:w-auto flex items-center justify-center bg-white hover:bg-slate-50 text-slate-900 border border-slate-200 px-8 py-4 rounded-xl font-bold text-lg transition-colors shadow-sm">
            View live demo
          </Link>
        </div>
      </section>

      {/* --- FEATURES SECTION --- */}
      <section className="py-20 bg-white border-y border-slate-200">
        <div className="max-w-7xl mx-auto px-6">
          <div className="text-center mb-16">
            <h2 className="text-3xl font-bold text-slate-900 mb-4">Everything you need to succeed</h2>
            <p className="text-slate-600 max-w-2xl mx-auto">Built with cutting-edge technology to give you a complete picture of your financial health.</p>
          </div>
          
          <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
            <div className="p-8 bg-slate-50 rounded-2xl border border-slate-100 hover:shadow-md transition-shadow">
              <div className="w-12 h-12 bg-blue-100 text-blue-600 rounded-xl flex items-center justify-center mb-6">
                <PieChart size={24} />
              </div>
              <h3 className="text-xl font-bold text-slate-900 mb-3">Portfolio Tracking</h3>
              <p className="text-slate-600">Monitor your stocks, crypto, and cash in real-time. Understand your asset allocation at a glance.</p>
            </div>
            
            <div className="p-8 bg-slate-50 rounded-2xl border border-slate-100 hover:shadow-md transition-shadow">
              <div className="w-12 h-12 bg-green-100 text-green-600 rounded-xl flex items-center justify-center mb-6">
                <Bot size={24} />
              </div>
              <h3 className="text-xl font-bold text-slate-900 mb-3">AI Financial Advisor</h3>
              <p className="text-slate-600">Chat with our intelligent bot to get personalized budgeting advice and market trend analysis.</p>
            </div>

            <div className="p-8 bg-slate-50 rounded-2xl border border-slate-100 hover:shadow-md transition-shadow">
              <div className="w-12 h-12 bg-purple-100 text-purple-600 rounded-xl flex items-center justify-center mb-6">
                <ShieldCheck size={24} />
              </div>
              <h3 className="text-xl font-bold text-slate-900 mb-3">Bank-Grade Security</h3>
              <p className="text-slate-600">Your data is secured using industry-standard JWT authentication and bcrypt password hashing.</p>
            </div>
          </div>
        </div>
      </section>

      {/* --- CONTACT US SECTION --- */}
      <section className="py-20 bg-slate-900 text-white">
        <div className="max-w-7xl mx-auto px-6">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-16">
            
            {/* Contact Info */}
            <div>
              <h2 className="text-3xl font-bold mb-6">Get in touch</h2>
              <p className="text-slate-400 mb-8 leading-relaxed">
                Have questions about IntelliFin? Want to see a custom implementation for your business? Reach out to our team and we will get back to you within 24 hours.
              </p>
              
              <div className="space-y-6">
                <div className="flex items-center text-slate-300">
                  <div className="w-10 h-10 bg-slate-800 rounded-lg flex items-center justify-center mr-4">
                    <Mail size={20} className="text-blue-400" />
                  </div>
                  <span>support@intellifin.com</span>
                </div>
                <div className="flex items-center text-slate-300">
                  <div className="w-10 h-10 bg-slate-800 rounded-lg flex items-center justify-center mr-4">
                    <Phone size={20} className="text-blue-400" />
                  </div>
                  <span>+1 (555) 123-4567</span>
                </div>
                <div className="flex items-center text-slate-300">
                  <div className="w-10 h-10 bg-slate-800 rounded-lg flex items-center justify-center mr-4">
                    <MapPin size={20} className="text-blue-400" />
                  </div>
                  <span>123 Finance District, San Francisco, CA</span>
                </div>
              </div>
            </div>

            {/* Contact Form */}
            <div className="bg-slate-800 p-8 rounded-2xl border border-slate-700">
              <form className="space-y-4" onSubmit={(e) => e.preventDefault()}>
                <div>
                  <label className="block text-sm font-medium text-slate-400 mb-1">Full Name</label>
                  <input type="text" placeholder="John Doe" className="w-full px-4 py-3 bg-slate-900 border border-slate-700 rounded-lg focus:outline-none focus:border-blue-500 text-white placeholder-slate-600" />
                </div>
                <div>
                  <label className="block text-sm font-medium text-slate-400 mb-1">Email Address</label>
                  <input type="email" placeholder="john@example.com" className="w-full px-4 py-3 bg-slate-900 border border-slate-700 rounded-lg focus:outline-none focus:border-blue-500 text-white placeholder-slate-600" />
                </div>
                <div>
                  <label className="block text-sm font-medium text-slate-400 mb-1">Message</label>
                  <textarea rows="4" placeholder="How can we help you?" className="w-full px-4 py-3 bg-slate-900 border border-slate-700 rounded-lg focus:outline-none focus:border-blue-500 text-white placeholder-slate-600 resize-none"></textarea>
                </div>
                <button className="w-full bg-blue-600 hover:bg-blue-700 text-white font-bold py-3 rounded-lg transition-colors mt-2">
                  Send Message
                </button>
              </form>
            </div>

          </div>
        </div>
      </section>

      {/* --- FOOTER --- */}
      <footer className="bg-slate-950 py-8 border-t border-slate-800 text-center text-slate-500 text-sm">
        <p>&copy; {new Date().getFullYear()} IntelliFin. All rights reserved.</p>
      </footer>
    </div>
  );
};

export default Landing;