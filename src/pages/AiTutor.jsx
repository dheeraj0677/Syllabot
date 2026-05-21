import { useState, useRef, useEffect } from 'react';
import { motion } from 'framer-motion';
import { MessageCircle, Send, BookOpen, Sparkles, Loader2, Trash2, RotateCcw } from 'lucide-react';
import { useApp } from '../context/AppContext';
import db from '../db';
import { isGeminiReady, chat } from '../services/gemini';
import { useNavigate } from 'react-router-dom';
import { useLiveQuery } from 'dexie-react-hooks';

function renderMarkdown(text) {
  if (!text) return '';
  return text
    .replace(/```(\w*)\n([\s\S]*?)```/g, '<pre style="background:rgba(0,0,0,0.3);padding:12px;border-radius:8px;overflow-x:auto;margin:8px 0;font-size:0.82rem;"><code>$2</code></pre>')
    .replace(/## (.*)/g, '<h3 style="margin: 14px 0 6px; font-family: var(--font-heading); color: var(--text-primary);">$1</h3>')
    .replace(/### (.*)/g, '<h4 style="margin: 10px 0 4px; color: var(--accent-cyan); font-size: 0.95rem;">$1</h4>')
    .replace(/\*\*(.*?)\*\*/g, '<strong style="color: var(--text-primary);">$1</strong>')
    .replace(/`([^`]+)`/g, '<code style="background:rgba(34,211,238,0.1);padding:2px 6px;border-radius:4px;font-size:0.85em;color:var(--accent-cyan);">$1</code>')
    .replace(/^\- (.*)$/gm, '<li style="margin: 3px 0;">$1</li>')
    .replace(/^\d+\. (.*)$/gm, '<li style="margin: 3px 0;">$1</li>')
    .replace(/\n/g, '<br/>');
}

export default function AiTutor() {
  const navigate = useNavigate();
  const { subjects, aiReady, topics, recordStudy } = useApp();
  const [selectedSubject, setSelectedSubject] = useState('');
  const [messages, setMessages] = useState([]);
  const [input, setInput] = useState('');
  const [loading, setLoading] = useState(false);
  const chatEndRef = useRef(null);

  const subjectTopics = topics.filter(t => t.subjectId === Number(selectedSubject));
  const subject = subjects.find(s => s.id === Number(selectedSubject));

  useEffect(() => {
    chatEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages]);

  const sendMessage = async () => {
    if (!input.trim() || loading) return;
    const userMsg = input.trim();
    setInput('');
    setMessages(prev => [...prev, { role: 'user', content: userMsg }]);
    setLoading(true);

    try {
      const context = subject ? `Subject: ${subject.name}` : '';
      const response = await chat(userMsg, context);
      setMessages(prev => [...prev, { role: 'ai', content: response }]);
      await recordStudy(5);
    } catch (err) {
      setMessages(prev => [...prev, { role: 'ai', content: `❌ ${err.message}` }]);
    }
    setLoading(false);
  };

  const askAboutTopic = async (topicName) => {
    const prompt = `Explain the topic "${topicName}" from ${subject?.name || 'my syllabus'} in a clear and concise way. Include key concepts, examples, and 2-3 practice questions at the end.`;
    setInput('');
    setMessages(prev => [...prev, { role: 'user', content: `Explain: ${topicName}` }]);
    setLoading(true);
    try {
      const response = await chat(prompt, subject ? `Subject: ${subject.name}` : '');
      setMessages(prev => [...prev, { role: 'ai', content: response }]);
      await recordStudy(5);
    } catch (err) {
      setMessages(prev => [...prev, { role: 'ai', content: `❌ ${err.message}` }]);
    }
    setLoading(false);
  };

  const clearChat = () => setMessages([]);

  if (!aiReady) {
    return (
      <motion.div className="page" initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -20 }} transition={{ duration: 0.3 }}>
        <div className="page-header">
          <p className="section-subtitle">Your Personal</p>
          <h1 className="gradient-text">AI Tutor</h1>
        </div>
        <div className="empty-state">
          <div className="empty-icon">🤖</div>
          <h3>AI Not Connected</h3>
          <p>Add your free Gemini API key in Settings to chat with your AI tutor.</p>
          <button className="btn btn-primary" onClick={() => navigate('/settings')}>Go to Settings</button>
        </div>
      </motion.div>
    );
  }

  return (
    <motion.div className="page" initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -20 }} transition={{ duration: 0.3 }} style={{ display: 'flex', flexDirection: 'column', height: 'calc(100vh - 80px)' }}>
      <div className="page-header" style={{ flexShrink: 0 }}>
        <div className="flex-between">
          <div>
            <p className="section-subtitle">Your Personal</p>
            <h1 className="gradient-text">AI Tutor</h1>
          </div>
          <div className="flex-row gap-sm">
            <select className="form-select" value={selectedSubject} onChange={e => setSelectedSubject(e.target.value)} style={{ width: 'auto', minWidth: '160px' }}>
              <option value="">All Subjects</option>
              {subjects.map(s => <option key={s.id} value={s.id}>{s.name}</option>)}
            </select>
            {messages.length > 0 && (
              <button className="btn btn-ghost btn-sm" onClick={clearChat}><RotateCcw size={14} /> Clear</button>
            )}
          </div>
        </div>
      </div>

      {/* Quick Topic Buttons */}
      {selectedSubject && subjectTopics.length > 0 && messages.length === 0 && (
        <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} style={{ flexShrink: 0, marginBottom: 'var(--space-lg)' }}>
          <p className="text-sm mb-sm" style={{ color: 'var(--text-tertiary)' }}>Quick topics from your syllabus:</p>
          <div style={{ display: 'flex', flexWrap: 'wrap', gap: '8px' }}>
            {subjectTopics.slice(0, 8).map(t => (
              <button key={t.id} className="btn btn-secondary btn-sm" onClick={() => askAboutTopic(t.name)} style={{ borderColor: `${subject?.color}33` }}>
                <BookOpen size={12} /> {t.name}
              </button>
            ))}
          </div>
        </motion.div>
      )}

      {/* Welcome or Chat */}
      <div style={{ flex: 1, overflowY: 'auto', minHeight: 0, paddingBottom: 'var(--space-md)' }}>
        {messages.length === 0 ? (
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', height: '100%', minHeight: '300px' }}>
            <div style={{ textAlign: 'center' }}>
              <div style={{ fontSize: '4rem', marginBottom: '16px', opacity: 0.3 }}>💬</div>
              <h3 style={{ color: 'var(--text-secondary)', marginBottom: '8px' }}>Ask me anything!</h3>
              <p style={{ color: 'var(--text-tertiary)', maxWidth: '400px' }}>
                I can explain concepts, solve problems, generate practice questions, or help you understand any topic from your syllabus.
              </p>
              <div className="flex-row mt-lg" style={{ justifyContent: 'center', flexWrap: 'wrap' }}>
                {[
                  'Explain quantum entanglement simply',
                  'Quiz me on calculus',
                  'What is the Krebs cycle?',
                ].map(q => (
                  <button key={q} className="btn btn-secondary btn-sm" onClick={() => { setInput(q); }} style={{ fontSize: '0.78rem' }}>
                    <Sparkles size={12} /> {q}
                  </button>
                ))}
              </div>
            </div>
          </div>
        ) : (
          <div className="chat-container">
            {messages.map((msg, i) => (
              <motion.div
                key={i}
                className={`chat-bubble ${msg.role}`}
                initial={{ opacity: 0, y: 10, scale: 0.97 }}
                animate={{ opacity: 1, y: 0, scale: 1 }}
                transition={{ duration: 0.25 }}
              >
                {msg.role === 'user' ? (
                  <span>{msg.content}</span>
                ) : (
                  <div
                    style={{ lineHeight: 1.7 }}
                    dangerouslySetInnerHTML={{ __html: renderMarkdown(msg.content) }}
                  />
                )}
              </motion.div>
            ))}
            {loading && (
              <div className="chat-bubble ai" style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                <Loader2 size={16} style={{ animation: 'spin 0.6s linear infinite', color: 'var(--accent-violet)' }} />
                <span style={{ color: 'var(--text-tertiary)' }}>Thinking...</span>
              </div>
            )}
            <div ref={chatEndRef} />
          </div>
        )}
      </div>

      {/* Input */}
      <div style={{ flexShrink: 0, paddingTop: 'var(--space-md)' }}>
        <div className="chat-input-area">
          <input
            placeholder="Ask me anything about your studies..."
            value={input}
            onChange={e => setInput(e.target.value)}
            onKeyDown={e => e.key === 'Enter' && !e.shiftKey && sendMessage()}
            disabled={loading}
          />
          <button
            className="btn btn-primary btn-icon"
            onClick={sendMessage}
            disabled={loading || !input.trim()}
            style={{ borderRadius: 'var(--radius-md)' }}
          >
            <Send size={18} />
          </button>
        </div>
      </div>
    </motion.div>
  );
}
