import { useEffect, useRef, useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import {
  Bot,
  Check,
  Copy,
  ExternalLink,
  MessageSquareText,
  Send,
  Sparkles,
  Trash2,
  X,
} from 'lucide-react';
import { useDispatch, useSelector } from 'react-redux';
import { Link } from 'react-router-dom';
import type { ChatMessage } from '@shared/types';
import { sendChatbotMessage } from '@/services/chatbotService';
import type { AppDispatch, RootState } from '@/store';
import { setChatbotOpen } from '@/store/uiSlice';
import toast from 'react-hot-toast';

const SUGGESTED_QUESTIONS = [
  'Mere liye kaun si government scheme available hai?',
  'Main B.Tech final year mein hoon, kaun si jobs bhar sakta hoon?',
  'UP scholarship ke liye kya documents chahiye?',
  'Which PSU jobs accept final-year CSE students?',
  'My family income is 2 lakh. Which scholarships match me?',
  'Which opportunities are closing this week?',
];

export function YojanaMitraChatbot() {
  const dispatch = useDispatch<AppDispatch>();
  const { chatbotOpen, chatbotInitialPrompt, language } = useSelector((s: RootState) => s.ui);
  const { profile, user } = useSelector((s: RootState) => s.auth);
  const { items } = useSelector((s: RootState) => s.opportunities);

  const [messages, setMessages] = useState<ChatMessage[]>([
    {
      id: 'welcome',
      role: 'assistant',
      content:
        'Namaste! I am Yojana Mitra AI. Ask me in English, Hindi, or Hinglish about verified government schemes, scholarships, and PSU/govt jobs.',
      createdAt: new Date().toISOString(),
    },
  ]);
  const [input, setInput] = useState('');
  const [loading, setLoading] = useState(false);
  const [copiedId, setCopiedId] = useState<string | null>(null);
  const [consentToSave, setConsentToSave] = useState<boolean>(
    Boolean(profile?.privacyConsent?.chatHistoryConsent),
  );
  const scrollRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (chatbotInitialPrompt) {
      setInput(chatbotInitialPrompt);
    }
  }, [chatbotInitialPrompt]);

  useEffect(() => {
    scrollRef.current?.scrollTo({ top: scrollRef.current.scrollHeight, behavior: 'smooth' });
  }, [messages, loading]);

  const handleSend = async (textOverride?: string) => {
    const query = (textOverride ?? input).trim();
    if (!query || loading) return;

    const userMsg: ChatMessage = {
      id: `u_${Date.now()}`,
      role: 'user',
      content: query,
      createdAt: new Date().toISOString(),
    };

    const nextMessages = [...messages, userMsg];
    setMessages(nextMessages);
    if (!textOverride) setInput('');
    setLoading(true);

    try {
      const res = await sendChatbotMessage({
        message: query,
        language: language === 'en' ? 'auto' : language,
        consentToSave,
        history: nextMessages.map((m) => ({ role: m.role, content: m.content })),
        userProfile: profile,
        catalogPool: items,
      });

      const assistantMsg: ChatMessage = {
        id: `a_${Date.now()}`,
        role: 'assistant',
        content: res.reply,
        language: res.language,
        citations: res.citations,
        suggestedFollowUps: res.suggestedFollowUps,
        disclaimer: res.disclaimer,
        createdAt: new Date().toISOString(),
      };
      setMessages((prev) => [...prev, assistantMsg]);
    } catch {
      toast.error('Unable to reach Yojana Mitra AI right now.');
    } finally {
      setLoading(false);
    }
  };

  const handleCopy = async (id: string, text: string) => {
    await navigator.clipboard.writeText(text);
    setCopiedId(id);
    setTimeout(() => setCopiedId(null), 1500);
  };

  const clearChat = () => {
    setMessages([
      {
        id: 'welcome',
        role: 'assistant',
        content:
          'Chat cleared! Ask me about any scheme, scholarship, PSU recruitment, or deadline.',
        createdAt: new Date().toISOString(),
      },
    ]);
  };

  return (
    <>
      {/* Floating Chat Button */}
      <button
        type="button"
        onClick={() => dispatch(setChatbotOpen(!chatbotOpen))}
        aria-label="Open Yojana Mitra AI Assistant"
        className="fixed bottom-5 right-5 z-50 flex items-center gap-2 rounded-full bg-primary px-4 py-3.5 text-sm font-semibold text-white shadow-elevated transition hover:bg-primary-hover dark:text-navy"
      >
        {chatbotOpen ? <X className="h-5 w-5" /> : <MessageSquareText className="h-5 w-5" />}
        <span className="hidden sm:inline">Yojana Mitra AI</span>
      </button>

      {/* Floating Chat Window */}
      <AnimatePresence>
        {chatbotOpen ? (
          <motion.section
            initial={{ opacity: 0, y: 18, scale: 0.96 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 18, scale: 0.96 }}
            transition={{ duration: 0.2 }}
            aria-label="Yojana Mitra AI Chat Window"
            className="fixed bottom-20 right-4 z-50 flex h-[540px] max-h-[80vh] w-[calc(100vw-2rem)] max-w-[420px] flex-col overflow-hidden rounded-hero border border-border bg-surface shadow-elevated sm:right-5"
          >
            {/* Header */}
            <div className="flex items-center justify-between bg-navy px-4 py-3 text-white">
              <div className="flex items-center gap-2.5">
                <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-primary/30 text-secondary">
                  <Bot className="h-5 w-5" />
                </div>
                <div>
                  <div className="flex items-center gap-1.5 font-heading text-sm font-bold">
                    Yojana Mitra AI
                    <Sparkles className="h-3.5 w-3.5 text-amber-400" />
                  </div>
                  <div className="text-[11px] text-slate-300">
                    English • हिन्दी • Hinglish (Verified RAG)
                  </div>
                </div>
              </div>
              <div className="flex items-center gap-1">
                <button
                  type="button"
                  onClick={clearChat}
                  title="Clear chat"
                  className="rounded-lg p-1.5 text-slate-300 hover:bg-slate-800 hover:text-white"
                >
                  <Trash2 className="h-4 w-4" />
                </button>
                <button
                  type="button"
                  onClick={() => dispatch(setChatbotOpen(false))}
                  title="Close"
                  className="rounded-lg p-1.5 text-slate-300 hover:bg-slate-800 hover:text-white"
                >
                  <X className="h-4 w-4" />
                </button>
              </div>
            </div>

            {user ? (
              <div className="flex items-center justify-between border-b border-border bg-mint/60 px-4 py-1.5 text-[11px] text-ink-secondary">
                <label className="flex cursor-pointer items-center gap-1.5">
                  <input
                    type="checkbox"
                    checked={consentToSave}
                    onChange={(e) => setConsentToSave(e.target.checked)}
                    className="rounded border-border text-primary"
                  />
                  Save chat history to my account
                </label>
                <span>{profile?.personal?.state || 'Personalized'}</span>
              </div>
            ) : null}

            {/* Messages */}
            <div ref={scrollRef} className="flex-1 space-y-3 overflow-y-auto p-4">
              {messages.length <= 1 ? (
                <div className="space-y-1.5 pb-2">
                  <div className="text-[11px] font-semibold uppercase tracking-wider text-ink-secondary">
                    Try asking
                  </div>
                  <div className="flex flex-wrap gap-1.5">
                    {SUGGESTED_QUESTIONS.slice(0, 4).map((q) => (
                      <button
                        key={q}
                        type="button"
                        onClick={() => handleSend(q)}
                        className="rounded-xl border border-border bg-background px-2.5 py-1.5 text-left text-xs text-ink transition hover:border-primary hover:text-primary"
                      >
                        {q}
                      </button>
                    ))}
                  </div>
                </div>
              ) : null}

              {messages.map((msg) => (
                <div
                  key={msg.id}
                  className={`flex flex-col ${msg.role === 'user' ? 'items-end' : 'items-start'}`}
                >
                  <div
                    className={`max-w-[88%] whitespace-pre-line rounded-2xl px-3.5 py-2.5 text-sm leading-relaxed ${
                      msg.role === 'user'
                        ? 'bg-primary text-white dark:text-navy'
                        : 'border border-border bg-background text-ink'
                    }`}
                  >
                    {msg.content}

                    {msg.citations && msg.citations.length > 0 ? (
                      <div className="mt-3 space-y-1.5 border-t border-border pt-2">
                        <div className="text-[11px] font-semibold text-ink-secondary">
                          Verified Sources & Links:
                        </div>
                        {msg.citations.map((c) => {
                          const route =
                            c.opportunityType === 'scholarship'
                              ? `/scholarships/${c.slug}`
                              : c.opportunityType === 'job' || c.opportunityType === 'internship'
                                ? `/jobs/${c.slug}`
                                : `/schemes/${c.slug}`;
                          return (
                            <div
                              key={c.id}
                              className="flex items-center justify-between gap-2 rounded-lg bg-surface px-2.5 py-1.5 text-xs"
                            >
                              <Link to={route} className="truncate font-medium text-primary hover:underline">
                                {c.title}
                              </Link>
                              <a
                                href={c.officialUrl}
                                target="_blank"
                                rel="noopener noreferrer"
                                className="inline-flex shrink-0 items-center gap-1 text-[11px] font-semibold text-ink-secondary hover:text-primary"
                              >
                                Portal
                                <ExternalLink className="h-3 w-3" />
                              </a>
                            </div>
                          );
                        })}
                      </div>
                    ) : null}

                    {msg.disclaimer ? (
                      <p className="mt-2 text-[11px] text-ink-secondary">{msg.disclaimer}</p>
                    ) : null}
                  </div>

                  {msg.role === 'assistant' ? (
                    <button
                      type="button"
                      onClick={() => handleCopy(msg.id, msg.content)}
                      className="mt-1 inline-flex items-center gap-1 px-1 text-[11px] text-ink-secondary hover:text-primary"
                    >
                      {copiedId === msg.id ? (
                        <>
                          <Check className="h-3 w-3" /> Copied
                        </>
                      ) : (
                        <>
                          <Copy className="h-3 w-3" /> Copy
                        </>
                      )}
                    </button>
                  ) : null}
                </div>
              ))}

              {loading ? (
                <div className="inline-flex items-center gap-2 rounded-2xl border border-border bg-background px-3.5 py-2 text-xs text-ink-secondary">
                  <span className="h-2 w-2 animate-bounce rounded-full bg-primary" />
                  <span className="h-2 w-2 animate-bounce rounded-full bg-primary [animation-delay:0.15s]" />
                  <span className="h-2 w-2 animate-bounce rounded-full bg-primary [animation-delay:0.3s]" />
                  <span>Searching verified records...</span>
                </div>
              ) : null}
            </div>

            {/* Input */}
            <form
              onSubmit={(e) => {
                e.preventDefault();
                handleSend();
              }}
              className="flex items-center gap-2 border-t border-border bg-background p-3"
            >
              <input
                type="text"
                value={input}
                onChange={(e) => setInput(e.target.value)}
                placeholder="Ask in English, Hindi, or Hinglish..."
                className="flex-1 rounded-xl border border-border bg-surface px-3.5 py-2 text-sm text-ink focus:border-primary focus:outline-none"
              />
              <button
                type="submit"
                disabled={loading || !input.trim()}
                aria-label="Send message"
                className="rounded-xl bg-primary p-2.5 text-white transition hover:bg-primary-hover disabled:opacity-50 dark:text-navy"
              >
                <Send className="h-4 w-4" />
              </button>
            </form>
          </motion.section>
        ) : null}
      </AnimatePresence>
    </>
  );
}
