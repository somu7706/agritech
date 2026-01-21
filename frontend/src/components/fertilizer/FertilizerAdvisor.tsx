import { useState, useEffect, useRef } from 'react';
import { useNavigate } from 'react-router-dom';
import { motion, AnimatePresence } from 'framer-motion';
import { Send, User, Bot, Sparkles, AlertTriangle, Loader2, FlaskConical, ChevronRight } from 'lucide-react';
import { Card } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { cn } from '@/lib/utils';
import { useLanguage } from '@/contexts/LanguageContext';

interface Message {
  id: string;
  text: string;
  sender: 'user' | 'bot';
  timestamp: Date;
  navigateTo?: string;
}

export function FertilizerAdvisor() {
  const { language } = useLanguage();
  const navigate = useNavigate();
  const [messages, setMessages] = useState<Message[]>([
    {
      id: '1',
      text: language === 'te'
        ? "ఎరువులు, పోషకాలు లేదా నేల ఆరోగ్యం గురించి ప్రశ్న అడగండి."
        : language === 'hi'
          ? "उर्वरक, पोषक तत्व या मिट्टी से संबंधित प्रश्न पूछें।"
          : "Ask a specific question about fertilizers, nutrients, or soil health.",
      sender: 'bot',
      timestamp: new Date()
    }
  ]);
  const [input, setInput] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const [isOnline, setIsOnline] = useState(false);
  const messagesEndRef = useRef<HTMLDivElement>(null);

  const PYTHON_API_URL = 'https://wide-corners-clean.loca.lt'; // Python Chatbot Backend

  // Check backend health on mount
  useEffect(() => {
    fetch(`${PYTHON_API_URL}/health`)
      .then(() => setIsOnline(true))
      .catch(() => setIsOnline(false));
  }, []);

  const scrollToBottom = () => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  };

  useEffect(() => {
    scrollToBottom();
  }, [messages]);

  const handleSend = async () => {
    if (!input.trim() || isLoading) return;

    const userMsg: Message = {
      id: Date.now().toString(),
      text: input,
      sender: 'user',
      timestamp: new Date()
    };

    setMessages(prev => [...prev, userMsg]);
    setInput('');
    setIsLoading(true);

    try {
      const response = await fetch(`${PYTHON_API_URL}/chat`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          message: userMsg.text,
          context: "Focus on fertilizer recommendations, soil health, and nutrient management.",
          language: language === 'te' ? 'Telugu' : language === 'hi' ? 'Hindi' : 'English'
        })
      });

      if (!response.ok) throw new Error('API Error');

      const data = await response.json();

      const botMsg: Message = {
        id: (Date.now() + 1).toString(),
        text: data.response,
        sender: 'bot',
        timestamp: new Date(),
        navigateTo: data.navigate_to
      };

      setMessages(prev => [...prev, botMsg]);
    } catch (error) {
      console.error("Chat Error:", error);
      setMessages(prev => [...prev, {
        id: (Date.now() + 1).toString(),
        text: isOnline ? "Sorry, something went wrong processing your request." : "The Fertilizer AI Service (Python) is not running. Please ensure 'chatbot_backend.py' is started.",
        sender: 'bot',
        timestamp: new Date()
      }]);
    } finally {
      setIsLoading(false);
    }
  };

  const handleKeyPress = (e: React.KeyboardEvent) => {
    if (e.key === 'Enter') handleSend();
  };

  return (
    <div className="max-w-4xl mx-auto py-4 space-y-6">
      {/* Header */}
      <motion.div
        initial={{ opacity: 0, y: -20 }}
        animate={{ opacity: 1, y: 0 }}
        className="flex items-center justify-between"
      >
        <div className="flex items-center gap-3">
          <div className="p-3 bg-emerald-500/10 rounded-2xl text-emerald-600">
            <FlaskConical className="h-8 w-8" />
          </div>
          <div>
            <h1 className="text-3xl font-black bg-gradient-to-r from-emerald-600 to-primary bg-clip-text text-transparent uppercase tracking-tight">
              Fertilizer AI Chat
            </h1>
            <p className="text-muted-foreground font-medium">Expert Advice on Nutrients & Soil</p>
          </div>
        </div>

        {/* Status Badge */}
        <div className={cn(
          "px-3 py-1.5 rounded-full border text-[10px] font-black uppercase tracking-widest flex items-center gap-2",
          isOnline ? "bg-emerald-500/10 text-emerald-600 border-emerald-500/20" : "bg-red-500/10 text-red-600 border-red-500/20"
        )}>
          <div className={cn("h-2 w-2 rounded-full", isOnline ? "bg-emerald-500 animate-pulse" : "bg-red-500")} />
          {isOnline ? "AI Active" : "Service Offline"}
        </div>
      </motion.div>

      {/* Chat Area */}
      <Card className="h-[600px] flex flex-col border-none shadow-2xl rounded-[2rem] overflow-hidden bg-card/50 backdrop-blur-sm">
        <div className="flex-1 overflow-y-auto p-6 space-y-6 scrollbar-thin scrollbar-thumb-primary/10 scrollbar-track-transparent">
          {messages.map((msg) => (
            <motion.div
              key={msg.id}
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              className={cn(
                "flex gap-4 max-w-[80%]",
                msg.sender === 'user' ? "ml-auto flex-row-reverse" : ""
              )}
            >
              <div className={cn(
                "h-10 w-10 rounded-full flex items-center justify-center shrink-0 shadow-lg",
                msg.sender === 'user' ? "bg-primary text-white" : "bg-emerald-500 text-white"
              )}>
                {msg.sender === 'user' ? <User className="h-5 w-5" /> : <Bot className="h-5 w-5" />}
              </div>

              <div className={cn(
                "p-5 rounded-3xl shadow-sm text-sm leading-relaxed",
                msg.sender === 'user'
                  ? "bg-primary/10 text-foreground rounded-tr-none"
                  : "bg-white dark:bg-muted text-foreground rounded-tl-none border-2 border-emerald-500/10"
              )}>
                <p className="whitespace-pre-wrap">{msg.text}</p>

                {msg.navigateTo && (
                  <motion.div
                    initial={{ opacity: 0, scale: 0.9 }}
                    animate={{ opacity: 1, scale: 1 }}
                    className="mt-4 pt-4 border-t border-emerald-500/10"
                  >
                    <Button
                      onClick={() => navigate(msg.navigateTo!)}
                      variant="outline"
                      className="w-full justify-between bg-emerald-500/5 hover:bg-emerald-500/10 border-emerald-500/20 text-emerald-600 font-bold group"
                    >
                      {language === 'te' ? 'ఫీచర్ తెరవండి' : language === 'hi' ? 'सुविधा खोलें' : 'Open Feature'}
                      <ChevronRight className="h-4 w-4 group-hover:translate-x-1 transition-transform" />
                    </Button>
                  </motion.div>
                )}

                <p className="text-[10px] opacity-40 mt-2 font-medium uppercase tracking-wider">
                  {msg.timestamp.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                </p>
              </div>
            </motion.div>
          ))}

          {isLoading && (
            <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} className="flex gap-4">
              <div className="h-10 w-10 rounded-full bg-emerald-500 text-white flex items-center justify-center shrink-0 shadow-lg">
                <Loader2 className="h-5 w-5 animate-spin" />
              </div>
              <div className="p-5 rounded-3xl rounded-tl-none bg-white dark:bg-muted text-foreground border-2 border-emerald-500/10 flex items-center gap-2">
                <span className="text-xs font-bold text-muted-foreground animate-pulse">Thinking...</span>
              </div>
            </motion.div>
          )}
          <div ref={messagesEndRef} />
        </div>

        {/* Input Area */}
        <div className="p-4 bg-background/80 backdrop-blur border-t flex gap-3">
          <Input
            value={input}
            onChange={(e) => setInput(e.target.value)}
            onKeyDown={handleKeyPress}
            placeholder="Ask about NPK, Urea, or Organic Fertilizers..."
            className="h-14 rounded-2xl border-2 border-muted focus:border-emerald-500 text-lg shadow-inner bg-muted/30"
            disabled={isLoading}
          />
          <Button
            onClick={handleSend}
            disabled={isLoading || !input.trim()}
            className="h-14 w-14 rounded-2xl bg-emerald-600 hover:bg-emerald-700 shadow-lg shadow-emerald-500/20 shrink-0"
          >
            {isLoading ? <Loader2 className="h-6 w-6 animate-spin" /> : <Send className="h-6 w-6" />}
          </Button>
        </div>
      </Card>

      {!isOnline && (
        <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} className="flex items-center justify-center gap-2 text-red-500 text-sm font-medium bg-red-500/5 p-3 rounded-xl border border-red-500/10">
          <AlertTriangle className="h-4 w-4" />
          <span>Backend Offline: Run 'python chatbot_backend.py' in /fertilizer folder.</span>
        </motion.div>
      )}
    </div>
  );
}
