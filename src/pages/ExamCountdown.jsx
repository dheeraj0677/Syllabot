import { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { useLiveQuery } from 'dexie-react-hooks';
import { Plus, X, Timer, Calendar, AlertTriangle, Trash2, BookOpen } from 'lucide-react';
import { useApp } from '../context/AppContext';
import db from '../db';

function useCountdown(targetDate) {
  const [timeLeft, setTimeLeft] = useState({ days: 0, hours: 0, minutes: 0, seconds: 0 });

  useEffect(() => {
    const tick = () => {
      const now = new Date().getTime();
      const target = new Date(targetDate).getTime();
      const diff = target - now;

      if (diff <= 0) {
        setTimeLeft({ days: 0, hours: 0, minutes: 0, seconds: 0 });
        return;
      }

      setTimeLeft({
        days: Math.floor(diff / (1000 * 60 * 60 * 24)),
        hours: Math.floor((diff % (1000 * 60 * 60 * 24)) / (1000 * 60 * 60)),
        minutes: Math.floor((diff % (1000 * 60 * 60)) / (1000 * 60)),
        seconds: Math.floor((diff % (1000 * 60)) / 1000),
      });
    };

    tick();
    const interval = setInterval(tick, 1000);
    return () => clearInterval(interval);
  }, [targetDate]);

  return timeLeft;
}

function ExamCard({ exam, subject, onDelete }) {
  const { days, hours, minutes, seconds } = useCountdown(exam.date);
  const totalDays = days;

  const urgencyColor = totalDays <= 3 ? 'var(--accent-red)' : totalDays <= 7 ? 'var(--accent-amber)' : totalDays <= 14 ? 'var(--accent-cyan)' : 'var(--accent-emerald)';
  const urgencyGlow = totalDays <= 3 ? 'var(--shadow-glow-pink)' : totalDays <= 7 ? '0 0 20px rgba(251,191,36,0.2)' : 'none';
  const isPast = new Date(exam.date) < new Date();

  return (
    <motion.div
      className="glass-card"
      initial={{ opacity: 0, scale: 0.95 }}
      animate={{ opacity: 1, scale: 1 }}
      style={{
        borderTop: `3px solid ${subject?.color || urgencyColor}`,
        background: isPast ? 'rgba(255,255,255,0.02)' : `linear-gradient(180deg, ${subject?.color || urgencyColor}08, transparent)`,
        opacity: isPast ? 0.4 : 1,
        boxShadow: !isPast ? urgencyGlow : 'none',
      }}
    >
      <div className="flex-between" style={{ marginBottom: '12px' }}>
        <div>
          <div style={{ fontWeight: 600, fontSize: '1.05rem' }}>{exam.title}</div>
          <div className="text-xs" style={{ color: 'var(--text-tertiary)', marginTop: '2px' }}>
            <span style={{ color: subject?.color }}>{subject?.name || 'General'}</span>
            {' · '}
            {new Date(exam.date).toLocaleDateString('en-US', { weekday: 'short', month: 'short', day: 'numeric' })}
          </div>
        </div>
        <button className="btn btn-ghost btn-icon" onClick={() => onDelete(exam.id)} style={{ color: 'var(--text-tertiary)' }}>
          <Trash2 size={16} />
        </button>
      </div>

      {isPast ? (
        <div className="badge badge-emerald">✓ Completed</div>
      ) : (
        <>
          <div className="countdown-digits" style={{ margin: '16px 0' }}>
            {[
              { value: days, label: 'Days' },
              { value: hours, label: 'Hours' },
              { value: minutes, label: 'Min' },
              { value: seconds, label: 'Sec' },
            ].map(unit => (
              <div key={unit.label} className="countdown-unit">
                <div className="countdown-number" style={{ fontSize: '1.8rem', color: urgencyColor, WebkitTextFillColor: urgencyColor, background: 'none' }}>
                  {String(unit.value).padStart(2, '0')}
                </div>
                <div className="countdown-label">{unit.label}</div>
              </div>
            ))}
          </div>

          {totalDays <= 3 && (
            <div className="flex-row gap-sm" style={{ justifyContent: 'center' }}>
              <AlertTriangle size={14} style={{ color: 'var(--accent-red)' }} />
              <span className="text-sm" style={{ color: 'var(--accent-red)', fontWeight: 600 }}>
                {totalDays === 0 ? 'Exam is today!' : `Only ${totalDays} day${totalDays === 1 ? '' : 's'} left!`}
              </span>
            </div>
          )}
        </>
      )}

      {exam.topics && exam.topics.length > 0 && (
        <div style={{ marginTop: '12px', display: 'flex', flexWrap: 'wrap', gap: '6px' }}>
          {exam.topics.map((t, i) => (
            <span key={i} className="badge" style={{ background: `${subject?.color || 'var(--accent-cyan)'}15`, color: subject?.color || 'var(--accent-cyan)' }}>
              {t}
            </span>
          ))}
        </div>
      )}
    </motion.div>
  );
}

export default function ExamCountdown() {
  const { subjects } = useApp();
  const exams = useLiveQuery(() => db.exams.toArray()) || [];
  const topics = useLiveQuery(() => db.topics.toArray()) || [];
  const [showModal, setShowModal] = useState(false);
  const [form, setForm] = useState({ subjectId: '', title: '', date: '', topics: '' });

  const getSubject = (id) => subjects.find(s => s.id === id);

  const handleAdd = async () => {
    if (!form.title.trim() || !form.date) return;
    const topicList = form.topics.split(',').map(t => t.trim()).filter(Boolean);
    await db.exams.add({
      subjectId: Number(form.subjectId) || null,
      title: form.title.trim(),
      date: form.date,
      topics: topicList,
    });
    setForm({ subjectId: '', title: '', date: '', topics: '' });
    setShowModal(false);
  };

  const handleDelete = async (id) => {
    await db.exams.delete(id);
  };

  const sortedExams = [...exams].sort((a, b) => {
    const aPast = new Date(a.date) < new Date();
    const bPast = new Date(b.date) < new Date();
    if (aPast !== bPast) return aPast ? 1 : -1;
    return new Date(a.date) - new Date(b.date);
  });

  const upcomingCount = exams.filter(e => new Date(e.date) >= new Date()).length;

  return (
    <motion.div className="page" initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -20 }} transition={{ duration: 0.3 }}>
      <div className="page-header">
        <div className="flex-between">
          <div>
            <p className="section-subtitle">Countdown & Prioritize</p>
            <h1 className="gradient-text">Exam Countdown</h1>
            <p>{upcomingCount} upcoming exam{upcomingCount !== 1 ? 's' : ''}</p>
          </div>
          <button className="btn btn-primary" onClick={() => setShowModal(true)}><Plus size={18} /> Add Exam</button>
        </div>
      </div>

      {sortedExams.length === 0 ? (
        <div className="empty-state">
          <div className="empty-icon">⏰</div>
          <h3>No exams added</h3>
          <p>Add your exam dates to see countdowns and get AI-prioritized revision plans.</p>
          <button className="btn btn-primary" onClick={() => setShowModal(true)}><Plus size={18} /> Add Your First Exam</button>
        </div>
      ) : (
        <div className="grid-2" style={{ gap: 'var(--space-lg)' }}>
          {sortedExams.map((exam, i) => (
            <motion.div key={exam.id} initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.08 * i }}>
              <ExamCard exam={exam} subject={getSubject(exam.subjectId)} onDelete={handleDelete} />
            </motion.div>
          ))}
        </div>
      )}

      {/* Add Modal */}
      <AnimatePresence>
        {showModal && (
          <motion.div className="modal-overlay" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} onClick={() => setShowModal(false)}>
            <motion.div className="modal" initial={{ scale: 0.9, opacity: 0 }} animate={{ scale: 1, opacity: 1 }} exit={{ scale: 0.9, opacity: 0 }} onClick={e => e.stopPropagation()}>
              <div className="modal-header">
                <h3>Add Exam</h3>
                <button className="modal-close" onClick={() => setShowModal(false)}><X size={16} /></button>
              </div>

              <div className="form-group">
                <label className="form-label">Exam Title</label>
                <input className="form-input" placeholder="e.g. Midterm, Final Exam..." value={form.title} onChange={e => setForm(f => ({ ...f, title: e.target.value }))} autoFocus />
              </div>

              <div className="form-group">
                <label className="form-label">Subject</label>
                <select className="form-select" value={form.subjectId} onChange={e => setForm(f => ({ ...f, subjectId: e.target.value }))}>
                  <option value="">Select subject (optional)...</option>
                  {subjects.map(s => <option key={s.id} value={s.id}>{s.name}</option>)}
                </select>
              </div>

              <div className="form-group">
                <label className="form-label">Exam Date</label>
                <input type="date" className="form-input" value={form.date} onChange={e => setForm(f => ({ ...f, date: e.target.value }))} />
              </div>

              <div className="form-group">
                <label className="form-label">Key Topics (comma separated, optional)</label>
                <input className="form-input" placeholder="e.g. Calculus, Linear Algebra, Probability..." value={form.topics} onChange={e => setForm(f => ({ ...f, topics: e.target.value }))} />
              </div>

              <div className="modal-actions">
                <button className="btn btn-secondary" onClick={() => setShowModal(false)}>Cancel</button>
                <button className="btn btn-primary" onClick={handleAdd}>Add Exam</button>
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </motion.div>
  );
}
