import React, { useEffect, useRef, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { AnimatePresence, motion } from 'framer-motion';
import { ArrowRight, Bot, Send, Sparkles, X } from 'lucide-react';
import api, { getErrorMessage } from '../services/api';
import { useAuth } from '../context/AuthContext';

const QUICK_PROMPTS = [
  'Broken Dell laptop',
  'Recyclers in Bengaluru',
  'Swollen power bank',
  'How do reward points work?',
];

function formatReply(text) {
  return text.split('\n').map((line, i) => {
    const parts = line.split(/(\*\*[^*]+\*\*|\*[^*]+\*)/g);
    return (
      <p key={i} className={i > 0 ? 'mt-1.5' : ''}>
        {parts.map((part, idx) => {
          if (part.startsWith('**') && part.endsWith('**')) {
            return (
              <strong key={idx} className="font-bold text-[#B6F36B]">
                {part.slice(2, -2)}
              </strong>
            );
          }
          if (part.startsWith('*') && part.endsWith('*')) {
            return (
              <em key={idx} className="italic text-[#F1F5EB]/90">
                {part.slice(1, -1)}
              </em>
            );
          }
          return <span key={idx}>{part}</span>;
        })}
      </p>
    );
  });
}

export default function AiAgentWidget() {
  const [open, setOpen] = useState(false);
  const [input, setInput] = useState('');
  const [sending, setSending] = useState(false);
  const [modeLabel, setModeLabel] = useState('EcoCycle AI');
  const [messages, setMessages] = useState([
    {
      role: 'assistant',
      content:
        'Hi! I am the **EcoCycle AI Agent**. Describe any electronic item to get its category, hazard level, and prep tips—or ask for approved recyclers in your city.',
      actions: [],
    },
  ]);

  const listRef = useRef(null);
  const navigate = useNavigate();
  const { user } = useAuth();

  useEffect(() => {
    if (listRef.current) {
      listRef.current.scrollTop = listRef.current.scrollHeight;
    }
  }, [messages, open]);

  const sendMessage = async (textToSend) => {
    const trimmed = (textToSend ?? input).trim();
    if (!trimmed || sending) return;

    const userMsg = { role: 'user', content: trimmed };
    const nextMessages = [...messages, userMsg];
    setMessages(nextMessages);
    if (!textToSend) setInput('');
    setSending(true);

    try {
      const historyPayload = nextMessages.slice(-8).map((m) => ({
        role: m.role,
        content: m.content,
      }));
      const { data } = await api.post('/ai/chat', {
        message: trimmed,
        history: historyPayload,
      });

      setModeLabel(data.mode === 'gemini' ? 'Gemini AI' : 'EcoCycle AI');
      setMessages((prev) => [
        ...prev,
        {
          role: 'assistant',
          content: data.reply,
          actions: data.actions || [],
        },
      ]);
    } catch (err) {
      setMessages((prev) => [
        ...prev,
        {
          role: 'assistant',
          content: getErrorMessage(err, 'Unable to reach EcoCycle AI right now.'),
          actions: [],
        },
      ]);
    } finally {
      setSending(false);
    }
  };

  const handleActionClick = (path) => {
    setOpen(false);
    if (!user && path.startsWith('/user')) {
      navigate(`/login?next=${encodeURIComponent(path)}`);
    } else {
      navigate(path);
    }
  };

  return (
    <div className="fixed bottom-5 right-5 z-50">
      <AnimatePresence>
        {open && (
          <motion.div
            key="ai-agent-panel"
            initial={{ opacity: 0, y: 20, scale: 0.95 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 16, scale: 0.95 }}
            transition={{ duration: 0.22 }}
            className="mb-3 flex h-[480px] w-[350px] sm:w-[390px] flex-col overflow-hidden rounded-3xl border border-[#B6F36B]/30 bg-[#07130E] text-[#F1F5EB] shadow-2xl"
          >
            {/* Header */}
            <div className="flex items-center justify-between border-b border-[#F1F5EB]/12 bg-[#10291D] px-4 py-3.5">
              <div className="flex items-center gap-2.5">
                <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-[#B6F36B] text-[#07130E]">
                  <Bot className="h-5 w-5" />
                </div>
                <div>
                  <h4 className="font-display text-sm font-bold text-[#F1F5EB]">
                    EcoCycle AI Agent
                  </h4>
                  <p className="flex items-center gap-1 text-[10px] font-semibold uppercase tracking-wider text-[#B6F36B]">
                    <Sparkles className="h-3 w-3" />
                    {modeLabel} • Live DB Grounded
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setOpen(false)}
                className="rounded-lg p-1.5 text-[#F1F5EB]/60 hover:bg-[#07130E] hover:text-[#F1F5EB]"
                aria-label="Close AI assistant"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            {/* Messages */}
            <div ref={listRef} className="flex-1 space-y-3 overflow-y-auto p-4 text-xs">
              {messages.map((msg, idx) => (
                <div
                  key={idx}
                  className={`flex flex-col ${
                    msg.role === 'user' ? 'items-end' : 'items-start'
                  }`}
                >
                  <div
                    className={`max-w-[85%] rounded-2xl px-3.5 py-2.5 leading-relaxed ${
                      msg.role === 'user'
                        ? 'bg-[#B6F36B] font-semibold text-[#07130E]'
                        : 'border border-[#F1F5EB]/12 bg-[#10291D]/90 text-[#F1F5EB]'
                    }`}
                  >
                    {msg.role === 'user' ? msg.content : formatReply(msg.content)}
                  </div>

                  {msg.actions?.length > 0 && (
                    <div className="mt-2 flex flex-wrap gap-1.5">
                      {msg.actions.map((act) => (
                        <button
                          key={act.label}
                          type="button"
                          onClick={() => handleActionClick(act.path)}
                          className="inline-flex items-center gap-1 rounded-full border border-[#B6F36B]/50 bg-[#10291D] px-3 py-1 text-[11px] font-semibold text-[#B6F36B] hover:bg-[#B6F36B] hover:text-[#07130E] transition-colors"
                        >
                          {act.label}
                          <ArrowRight className="h-3 w-3" />
                        </button>
                      ))}
                    </div>
                  )}
                </div>
              ))}

              {sending && (
                <div className="flex items-center gap-2 text-[11px] text-[#B6F36B]">
                  <span className="h-2 w-2 rounded-full bg-[#B6F36B] animate-ping" />
                  Analyzing with EcoCycle database...
                </div>
              )}
            </div>

            {/* Quick Prompts */}
            <div className="flex gap-1.5 overflow-x-auto border-t border-[#F1F5EB]/10 px-3 py-2">
              {QUICK_PROMPTS.map((q) => (
                <button
                  key={q}
                  type="button"
                  onClick={() => sendMessage(q)}
                  className="shrink-0 rounded-full border border-[#F1F5EB]/15 bg-[#10291D]/70 px-2.5 py-1 text-[10px] font-medium text-[#F1F5EB]/85 hover:border-[#B6F36B] hover:text-[#B6F36B]"
                >
                  {q}
                </button>
              ))}
            </div>

            {/* Input */}
            <form
              onSubmit={(e) => {
                e.preventDefault();
                sendMessage();
              }}
              className="flex items-center gap-2 border-t border-[#F1F5EB]/12 bg-[#07130E] p-3"
            >
              <input
                type="text"
                value={input}
                onChange={(e) => setInput(e.target.value)}
                placeholder="Ask about a device, city, or pickup..."
                className="flex-1 rounded-xl border border-[#F1F5EB]/20 bg-[#10291D]/80 px-3 py-2 text-xs text-[#F1F5EB] placeholder:text-[#F1F5EB]/45 focus:border-[#B6F36B] focus:outline-none"
              />
              <button
                type="submit"
                disabled={sending || !input.trim()}
                className="flex h-8 w-8 items-center justify-center rounded-xl bg-[#B6F36B] text-[#07130E] hover:bg-[#a6ea52] disabled:opacity-40"
                aria-label="Send message"
              >
                <Send className="h-3.5 w-3.5" />
              </button>
            </form>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Floating Launcher Button */}
      <motion.button
        type="button"
        whileHover={{ scale: 1.05 }}
        whileTap={{ scale: 0.95 }}
        onClick={() => setOpen((o) => !o)}
        className="relative flex items-center gap-2 rounded-full bg-[#B6F36B] px-4 py-3 text-xs font-bold text-[#07130E] shadow-[0_8px_30px_rgba(182,243,107,0.35)] hover:bg-[#a6ea52]"
        aria-label="Toggle EcoCycle AI Agent"
      >
        <Bot className="h-4 w-4" />
        <span className="hidden sm:inline">EcoCycle AI</span>
      </motion.button>
    </div>
  );
}
