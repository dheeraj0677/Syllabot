import { useState, useEffect, useRef } from 'react';
import { motion } from 'framer-motion';
import { useLiveQuery } from 'dexie-react-hooks';
import { Moon, Clock, Sparkles, Play, Pause, RotateCcw, Save, History, Loader2, Settings, ChevronDown } from 'lucide-react';
import { useApp } from '../context/AppContext';
import db from '../db';
import { isGeminiReady, generateStudyPlan } from '../services/gemini';
import { useNavigate } from 'react-router-dom';

function renderMarkdown(text) {
  if (!text) return '';
  return text
    .replace(/## (.*)/g, '<h3 style="margin: 16px 0 8px; font-family: var(--font-heading); color: var(--text-primary);">$1</h3>')
    .replace(/### (.*)/g, '<h4 style="margin: 12px 0 6px; color: var(--accent-cyan);">$1</h4>')
    .replace(/\*\*(.*?)\*\*/g, '<strong style="color: var(--text-primary);">$1</strong>')
    .replace(/^\- (.*)$/gm, '<li style="margin: 4px 0; padding-left: 4px;">$1</li>')
    .replace(/^\d+\. (.*)$/gm, '<li style="margin: 4px 0; padding-left: 4px;">$1</li>')
    .replace(/\n/g, '<br/>');
}

export default function StudyPlan() {
  const navigate = useNavigate();
  const { subjects, topics, exams, aiReady, recordStudy } = useApp();
  const studyPlans = useLiveQuery(() => db.studyPlans.orderBy('date').reverse().toArray()) || [];
  const [hours, setHours] = useState(2);
  const [plan, setPlan] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [showHistory, setShowHistory] = useState(false);

  // Timer
  const [timerRunning, setTimerRunning] = useState(false);
  const [timerSeconds, setTimerSeconds] = useState(0);
  const intervalRef = useRef(null);

  useEffect(() => {
    if (timerRunning) {
      intervalRef.current = setInterval(() => {
        setTimerSeconds(s => s + 1);
      }, 1000);
    }
    return () => clearInterval(intervalRef.current);
  }, [timerRunning]);

  const formatTime = (secs) => {
    const h = Math.floor(secs / 3600);
    const m = Math.floor((secs % 3600) / 60);
    const s = secs % 60;
    return `${String(h).padStart(2, '0')}:${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`;
  };

  const handleGenerate = async () => {
    setLoading(true);
    setError('');
    try {
      const result = await generateStudyPlan(subjects, topics, exams, hours);
      setPlan(result);
    } catch (err) {
      setError(err.message);
    }
    setLoading(false);
  };

  const handleSave = async () => {
    if (!plan) return;
    await db.studyPlans.add({
      date: new Date().toISOString(),
      content: plan,
      completed: false,
      duration: hours,
    });
  };

  const startTimer = () => {
    setTimerRunning(true);
    recordStudy(0); // Will accumulate
  };

  const pauseTimer = () => {
    setTimerRunning(false);
    const minutes = Math.floor(timerSeconds / 60);
    if (minutes > 0) recordStudy(minutes);
  };

  const resetTimer = () => {
    setTimerRunning(false);
    const minutes = Math.floor(timerSeconds / 60);
    if (minutes > 0) recordStudy(minutes);
    setTimerSeconds(0);
  };

  const isNightMode = new Date().getHours() >= 18 || new Date().getHours() < 6;

  return (
    <motion.div className="page" initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -20 }} transition={{ duration: 0.3 }}>
      <div className="page-header">
        <p className="section-subtitle" style={{ color: 'var(--accent-violet)' }}>
          {isNightMode ? '🌙 Night Mode Active' : '📖 Study Planning'}
        </p>
        <h1 className="gradient-text">Study Plan</h1>
        <p>AI generates a personalized study plan based on your syllabus progress and upcoming exams.</p>
      </div>

      <div className="grid-2" style={{ gap: 'var(--space-xl)' }}>
        {/* Left: Generator */}
        <div>
          {!aiReady ? (
            <div className="glass-card" style={{ textAlign: 'center', padding: 'var(--space-2xl)', background: 'linear-gradient(135deg, rgba(167,139,250,0.08), rgba(244,114,182,0.05))' }}>
              <Settings size={40} style={{ color: 'var(--accent-violet)', marginBottom: '16px', opacity: 0.6 }} />
              <h3 style={{ marginBottom: '8px' }}>AI Not Connected</h3>
              <p style={{ color: 'var(--text-tertiary)', marginBottom: '16px' }}>Add your free Gemini API key in Settings to generate personalized study plans.</p>
              <button className="btn btn-primary" onClick={() => navigate('/settings')}>
                <Settings size={16} /> Go to Settings
              </button>
            </div>
          ) : (
            <>
              <div className="glass-card" style={{ background: 'linear-gradient(135deg, rgba(167,139,250,0.08), rgba(244,114,182,0.05))', marginBottom: 'var(--space-lg)' }}>
                <div style={{ marginBottom: 'var(--space-lg)' }}>
                  <label className="form-label">Study Duration</label>
                  <div className="flex-row gap-sm">
                    {[1, 1.5, 2, 2.5, 3].map(h => (
                      <button
                        key={h}
                        className={`btn ${hours === h ? 'btn-primary' : 'btn-secondary'} btn-sm`}
                        onClick={() => setHours(h)}
                      >
                        {h}h
                      </button>
                    ))}
                  </div>
                </div>

                <motion.button
                  className="btn btn-primary btn-lg w-full"
                  onClick={handleGenerate}
                  disabled={loading}
                  whileHover={{ scale: 1.02 }}
                  whileTap={{ scale: 0.98 }}
                  style={{
                    background: 'linear-gradient(135deg, #a78bfa, #f472b6)',
                    boxShadow: '0 4px 24px rgba(167, 139, 250, 0.4)',
                    fontSize: '1rem',
                  }}
                >
                  {loading ? (
                    <><Loader2 size={20} style={{ animation: 'spin 0.6s linear infinite' }} /> Generating Plan...</>
                  ) : (
                    <><Sparkles size={20} /> Generate Tonight's Study Plan</>
                  )}
                </motion.button>
              </div>

              {error && (
                <div className="glass-card" style={{ borderColor: 'rgba(248,113,113,0.3)', padding: '14px', marginBottom: 'var(--space-lg)' }}>
                  <p style={{ color: 'var(--accent-red)', fontSize: '0.88rem' }}>{error}</p>
                </div>
              )}

              {/* Generated Plan */}
              {plan && (
                <motion.div className="glass-card" initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} style={{ marginBottom: 'var(--space-lg)' }}>
                  <div className="flex-between mb-md">
                    <h3 style={{ fontFamily: 'var(--font-heading)', color: 'var(--accent-violet)' }}>Your Study Plan</h3>
                    <button className="btn btn-secondary btn-sm" onClick={handleSave}>
                      <Save size={14} /> Save
                    </button>
                  </div>
                  <div
                    style={{ lineHeight: 1.7, fontSize: '0.92rem', color: 'var(--text-secondary)' }}
                    dangerouslySetInnerHTML={{ __html: renderMarkdown(plan) }}
                  />
                </motion.div>
              )}
            </>
          )}
        </div>

        {/* Right: Timer + History */}
        <div>
          {/* Study Timer */}
          <div className="glass-card" style={{ textAlign: 'center', marginBottom: 'var(--space-lg)', background: 'linear-gradient(135deg, rgba(34,211,238,0.06), rgba(167,139,250,0.06))' }}>
            <h3 style={{ fontFamily: 'var(--font-heading)', marginBottom: 'var(--space-lg)' }}>Study Timer</h3>
            <div style={{
              width: 160, height: 160, margin: '0 auto var(--space-lg)',
              borderRadius: '50%', display: 'flex', alignItems: 'center', justifyContent: 'center',
              background: 'rgba(0,0,0,0.3)',
              border: `3px solid ${timerRunning ? 'var(--accent-cyan)' : 'var(--glass-border)'}`,
              boxShadow: timerRunning ? 'var(--shadow-glow-cyan)' : 'none',
              transition: 'all 0.3s',
            }}>
              <span style={{ fontFamily: 'var(--font-heading)', fontSize: '2rem', letterSpacing: '2px', background: 'var(--gradient-cyan-violet)', WebkitBackgroundClip: 'text', WebkitTextFillColor: 'transparent' }}>
                {formatTime(timerSeconds)}
              </span>
            </div>
            <div className="flex-row" style={{ justifyContent: 'center' }}>
              {!timerRunning ? (
                <button className="btn btn-primary" onClick={startTimer}><Play size={18} /> Start</button>
              ) : (
                <button className="btn btn-secondary" onClick={pauseTimer}><Pause size={18} /> Pause</button>
              )}
              <button className="btn btn-ghost" onClick={resetTimer}><RotateCcw size={18} /> Reset</button>
            </div>
          </div>

          {/* Plan History */}
          <div className="glass-card">
            <button className="flex-between w-full" style={{ background: 'none', border: 'none', color: 'var(--text-primary)', cursor: 'pointer', padding: 0 }} onClick={() => setShowHistory(h => !h)}>
              <h3 style={{ fontFamily: 'var(--font-heading)', display: 'flex', alignItems: 'center', gap: '8px' }}>
                <History size={20} /> Past Plans
              </h3>
              <ChevronDown size={18} style={{ transform: showHistory ? 'rotate(180deg)' : 'none', transition: 'transform 0.2s', color: 'var(--text-tertiary)' }} />
            </button>
            {showHistory && (
              <div className="flex-col gap-sm mt-md">
                {studyPlans.length === 0 ? (
                  <p className="text-sm" style={{ color: 'var(--text-tertiary)' }}>No saved plans yet.</p>
                ) : (
                  studyPlans.slice(0, 5).map(sp => (
                    <div key={sp.id} style={{ padding: '10px 14px', background: 'var(--glass-bg)', borderRadius: 'var(--radius-md)', border: '1px solid var(--glass-border)', cursor: 'pointer' }} onClick={() => setPlan(sp.content)}>
                      <div className="flex-between">
                        <span className="text-sm" style={{ fontWeight: 600 }}>
                          {new Date(sp.date).toLocaleDateString('en-US', { month: 'short', day: 'numeric' })}
                        </span>
                        <span className="badge badge-violet">{sp.duration}h</span>
                      </div>
                      <p className="text-xs mt-sm" style={{ color: 'var(--text-tertiary)' }}>
                        {sp.content?.substring(0, 80)}...
                      </p>
                    </div>
                  ))
                )}
              </div>
            )}
          </div>
        </div>
      </div>
    </motion.div>
  );
}
