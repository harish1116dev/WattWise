// src/components/AIInsights.tsx

import { X, Send, Sparkles } from 'lucide-react';
import { useState, useEffect, useRef } from 'react';
import ReactMarkdown from 'react-markdown';
import remarkGfm from 'remark-gfm';
import { ApplianceUsage } from '../lib/supabase';
import { generateCSVString } from '../utils/exportCSV'; 
import { startChatWithData, sendMessage, queryGemini } from '../lib/gemini'; 

interface Message {
  role: 'user' | 'model';
  text: string;
}

interface AIInsightsProps {
  applianceData: ApplianceUsage[];
  onClose: () => void;
}

export default function AIInsights({ applianceData, onClose }: AIInsightsProps) {
  const [messages, setMessages] = useState<Message[]>([]);
  const [input, setInput] = useState('');
  const [loading, setLoading] = useState(false);
  const [csvContext, setCsvContext] = useState('');
  const [isClosing, setIsClosing] = useState(false); // NEW STATE for exit animation
  const chatEndRef = useRef<HTMLDivElement>(null);

  // Scroll to the latest message
  useEffect(() => {
    chatEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages]);

  // Initial setup: Generate CSV and send the first prompt upon component load
  useEffect(() => {
    if (applianceData.length === 0 || csvContext) return; 

    const csvData = generateCSVString(applianceData);
    setCsvContext(csvData);
    
    setLoading(true);
    
    startChatWithData(csvData)
      .then(initialMessage => {
        setMessages([initialMessage]);
      })
      .catch(error => {
        console.error("AI Insights Error:", error);
        setMessages([{ role: 'model', text: 'Sorry, I failed to initialize the chat with your data. Please try again.' }]);
      })
      .finally(() => {
        setLoading(false);
      });
  }, [applianceData, csvContext]);


  const handleSend = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!input.trim() || loading || !csvContext) return;

    const userMessage: Message = { role: 'user', text: input.trim() };
    const newMessages = [...messages, userMessage];
    setMessages(newMessages);
    setInput('');
    setLoading(true);

    try {
      // Use `queryGemini` which will use the real API when available
      // and fall back to the existing mock `sendMessage` implementation.
      const modelResponse = await queryGemini(userMessage.text, csvContext);
      setMessages(prev => [...prev, modelResponse]);
    } catch (error) {
      console.error("Error sending message:", error);
      setMessages(prev => [...prev, { role: 'model', text: 'An error occurred while getting a response.' }]);
    } finally {
      setLoading(false);
    }
  };

  const handleClose = () => {
    setIsClosing(true);
    // Delay calling the external onClose (which unmounts the component) 
    // until the animation is complete (0.4s from CSS)
    setTimeout(onClose, 400); 
  };
  
  const animationClass = isClosing ? 'animate-ai-close' : 'animate-ai-open';

  return (
    <div 
        className={`relative backdrop-blur-xl bg-white/10 border border-white/20 rounded-2xl p-6 shadow-xl min-h-[500px] flex flex-col glass-glow animate-glow-pulse ${animationClass}`}
        style={{ transformOrigin: 'bottom right' }}
    >
      
      {/* Header */}
      <div className="flex justify-between items-center pb-4 border-b border-white/10 mb-4 animate-fadeIn">
        <div className='flex items-center gap-3'>
            <Sparkles className="w-6 h-6 text-pink-500 animate-float-up" />
            <h2 className="text-2xl font-bold bg-gradient-to-r from-pink-400 to-purple-400 bg-clip-text text-transparent">Smart Watt AI</h2>
        </div>
        <button 
            onClick={handleClose} // Use the new local handler
            className="p-2 text-slate-400 hover:text-white transition-colors rounded-full hover:bg-white/10"
            title="Minimize Chat"
        >
            <X className="w-5 h-5" />
        </button>
      </div>

      {/* Chat Messages Area */}
      <div className="flex-1 overflow-y-auto space-y-4 pr-2">
        {messages.length === 0 && !loading && (
             <div className="text-center text-slate-400 p-8">
                <Sparkles className="w-10 h-10 text-pink-500 mx-auto mb-2" />
                <p>Welcome! Preparing your energy data for analysis...</p>
             </div>
        )}
        {loading && messages.length === 0 && (
            <div className="flex items-center justify-center h-full">
                <div className="w-10 h-10 border-4 border-pink-500 border-t-transparent rounded-full animate-spin" />
            </div>
        )}
        
        {messages.map((msg, index) => (
          <div key={index} className={`flex ${msg.role === 'user' ? 'justify-end' : 'justify-start'}`} style={{animationDelay: `${index * 0.1}s`}}>
            <div
              className={`max-w-3/4 p-3 rounded-xl transition-all duration-300 ${
                msg.role === 'user'
                  ? 'bg-gradient-to-r from-blue-600 to-cyan-500 text-white rounded-br-none shadow-lg hover:shadow-xl'
                  : 'bg-gradient-to-br from-slate-700 to-slate-800 text-slate-100 rounded-tl-none shadow-lg hover:shadow-xl'
              }`}
            >
              {msg.role === 'model' ? (
                <div className="prose prose-invert max-w-none">
                  <ReactMarkdown remarkPlugins={[remarkGfm]}>{msg.text}</ReactMarkdown>
                </div>
              ) : (
                msg.text
              )}
            </div>
          </div>
        ))}
        {/* Loading indicator for incoming response */}
        {loading && messages.length > 0 && (
             <div className="flex justify-start">
                 <div className="p-3 bg-gradient-to-r from-slate-700 to-slate-800 text-slate-100 rounded-xl rounded-tl-none shadow-lg">
                    <div className="flex space-x-1">
                        <div className="w-2 h-2 bg-cyan-400 rounded-full animate-bounce" style={{ animationDelay: '0s' }}></div>
                        <div className="w-2 h-2 bg-purple-400 rounded-full animate-bounce" style={{ animationDelay: '0.2s' }}></div>
                        <div className="w-2 h-2 bg-pink-400 rounded-full animate-bounce" style={{ animationDelay: '0.4s' }}></div>
                    </div>
                 </div>
             </div>
        )}
        <div ref={chatEndRef} />
      </div>

      {/* Input Field */}
      <form onSubmit={handleSend} className="mt-4 flex gap-4">
        <input
          type="text"
          value={input}
          onChange={(e) => setInput(e.target.value)}
          placeholder="Ask about your energy usage..."
          className="flex-1 p-3 rounded-xl bg-slate-700/80 border border-slate-600 text-white placeholder-slate-400 focus:outline-none focus:ring-2 focus:ring-pink-500 focus:border-pink-500 transition-all duration-300"
          disabled={loading || !csvContext}
        />
        <button
          type="submit"
          disabled={!input.trim() || loading || !csvContext}
          className="p-3 bg-gradient-to-r from-pink-600 to-purple-600 hover:from-pink-700 hover:to-purple-700 text-white rounded-xl disabled:opacity-50 disabled:cursor-not-allowed shadow-lg hover:shadow-xl transition-all duration-300 flex items-center justify-center"
        >
          <Send className="w-5 h-5" />
        </button>
      </form>
    </div>
  );
}