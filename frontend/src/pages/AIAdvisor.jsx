import React, { useState, useEffect, useRef } from 'react';
import { useOutletContext } from 'react-router-dom';
import { Send, Bot, Sparkles } from 'lucide-react';
import API from '../api/axios';

const AIAdvisor = () => {
  // 1. Grab the user data and the refresh function we added to Dashboard
  const { userData } = useOutletContext();
  const [messages, setMessages] = useState([]);
  const [input, setInput] = useState('');
  const [isTyping, setIsTyping] = useState(false);
  const scrollRef = useRef(null);

  // 2. Initial Greeting - Personalizes the AI based on the DB income
  useEffect(() => {
    if (userData) {
      setMessages([
        { 
          role: 'bot', 
          content: `Hello ${userData.name}! I'm your IntelliFin AI. I see your monthly income is $${userData.monthlyIncome?.toLocaleString()}. How can I help you reach your financial goals today?` 
        }
      ]);
    }
  }, [userData]);

  // 3. Auto-scroll to keep the latest messages in view
  useEffect(() => {
    scrollRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages]);

  const handleSend = async (e) => {
    e.preventDefault();
    if (!input.trim()) return;

    const userMsg = { role: 'user', content: input };
    setMessages(prev => [...prev, userMsg]);
    const userPrompt = input;
    setInput('');
    setIsTyping(true);

    try {
      // 4. Hit your real Backend Gemini Route
      const res = await API.post('/auth/chat', { message: userPrompt });
      
      setMessages(prev => [...prev, { role: 'bot', content: res.data.advice }]);
    } catch (err) {
      setMessages(prev => [...prev, { 
        role: 'bot', 
        content: "I'm having trouble connecting to my financial database. Please check your connection or API key." 
      }]);
    } finally {
      setIsTyping(false);
    }
  };

  return (
    <div className="flex flex-col h-[calc(100vh-160px)] bg-white rounded-2xl border border-slate-200 shadow-sm overflow-hidden animate-in zoom-in-95 duration-300">
      {/* Header Area */}
      <div className="p-4 border-b border-slate-100 bg-slate-50 flex items-center justify-between">
        <div className="flex items-center space-x-3">
          <div className="bg-blue-600 p-2 rounded-lg text-white"><Bot size={20} /></div>
          <div>
            <h3 className="font-bold text-slate-800 text-sm">AI Financial Advisor</h3>
            <p className="text-xs text-green-500 font-medium flex items-center">
              <span className="w-1.5 h-1.5 bg-green-500 rounded-full mr-1.5 animate-pulse"></span> Gemini 1.5 Powered
            </p>
          </div>
        </div>
        <Sparkles size={18} className="text-amber-500" />
      </div>

      {/* Message History Area */}
      <div className="flex-1 overflow-y-auto p-6 space-y-4 bg-slate-50/30">
        {messages.map((msg, idx) => (
          <div key={idx} className={`flex ${msg.role === 'user' ? 'justify-end' : 'justify-start'}`}>
            <div className={`max-w-[80%] p-4 rounded-2xl text-sm shadow-sm ${
              msg.role === 'user' 
                ? 'bg-blue-600 text-white rounded-tr-none' 
                : 'bg-white text-slate-700 border border-slate-100 rounded-tl-none leading-relaxed'
            }`}>
              {msg.content}
            </div>
          </div>
        ))}
        {isTyping && (
          <div className="flex justify-start">
            <div className="bg-white p-4 rounded-2xl rounded-tl-none border border-slate-100 shadow-sm">
              <div className="flex space-x-1">
                <div className="w-1.5 h-1.5 bg-slate-400 rounded-full animate-bounce"></div>
                <div className="w-1.5 h-1.5 bg-slate-400 rounded-full animate-bounce [animation-delay:0.2s]"></div>
                <div className="w-1.5 h-1.5 bg-slate-400 rounded-full animate-bounce [animation-delay:0.4s]"></div>
              </div>
            </div>
          </div>
        )}
        <div ref={scrollRef} />
      </div>

      {/* Input Form */}
      <form onSubmit={handleSend} className="p-4 bg-white border-t border-slate-100 flex items-center space-x-4">
        <input 
          value={input}
          onChange={(e) => setInput(e.target.value)}
          placeholder="Ask about your budget or investment strategy..."
          className="flex-1 p-3 bg-slate-100 rounded-xl outline-none focus:ring-2 focus:ring-blue-500 text-sm transition-all"
        />
        <button 
          type="submit" 
          disabled={isTyping}
          className="bg-blue-600 hover:bg-blue-700 disabled:bg-slate-300 text-white p-3 rounded-xl transition-colors shadow-lg shadow-blue-200"
        >
          <Send size={18} />
        </button>
      </form>
    </div>
  );
};

// 5. CRITICAL FIX: The export statement
export default AIAdvisor;