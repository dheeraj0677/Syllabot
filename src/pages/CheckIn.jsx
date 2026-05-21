import { useState, useMemo } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { useLiveQuery } from 'dexie-react-hooks';
import { CheckCircle2, Clock, Calendar, ChevronDown, Check, ArrowRight } from 'lucide-react';
import { useApp } from '../context/AppContext';
import db, { DAYS } from '../db';

export default function CheckIn() {
  const { subjects, recordStudy } = useApp();
  const timetable = useLiveQuery(() => db.timetable.toArray()) || [];
  const checkins = useLiveQuery(() => db.checkins.toArray()) || [];
  const topics = useLiveQuery(() => db.topics.toArray()) || [];
  const [activeCheckIn, setActiveCheckIn] = useState(null);
  const [selectedTopics, setSelectedTopics] = useState([]);
  const [notes, setNotes] = useState('');

  const todayName = DAYS[new Date().getDay() === 0 ? 6 : new Date().getDay() - 1];
  const todayDate = new Date().toISOString().split('T')[0];

  const todayClasses = useMemo(() => {
    return timetable.filter(t => t.day === todayName).sort((a, b) => a.startTime.localeCompare(b.startTime));
  }, [timetable, todayName]);

  const getSubject = (id) => subjects.find(s => s.id === id);

  const isCheckedIn = (slotId) => {
    return checkins.some(c => {
      const cDate = new Date(c.date).toISOString().split('T')[0];
      return cDate === todayDate && c.subjectId === timetable.find(t => t.id === slotId)?.subjectId;
    });
  };

  const getSubjectTopics = (subjectId) => topics.filter(t => t.subjectId === subjectId && !t.completed);

  const startCheckIn = (slot) => {
    setActiveCheckIn(slot);
    setSelectedTopics([]);
    setNotes('');
  };

  const toggleTopicSelection = (topicId) => {
    setSelectedTopics(prev => prev.includes(topicId) ? prev.filter(id => id !== topicId) : [...prev, topicId]);
  };

  const submitCheckIn = async () => {
    if (!activeCheckIn) return;
    // Mark topics as completed
    for (const topicId of selectedTopics) {
      await db.topics.update(topicId, { completed: true });
    }
    // Save check-in
    await db.checkins.add({
      subjectId: activeCheckIn.subjectId,
      date: new Date().toISOString(),
      topicsCovered: selectedTopics,
      notes: notes.trim(),
    });
    // Record study activity
    await recordStudy(30);
    setActiveCheckIn(null);
    setSelectedTopics([]);
    setNotes('');
  };

  const recentCheckins = useMemo(() => {
    return [...checkins]
      .sort((a, b) => new Date(b.date) - new Date(a.date))
      .slice(0, 10);
  }, [checkins]);

  const now = new Date();
  const currentTime = `${String(now.getHours()).padStart(2, '0')}:${String(now.getMinutes()).padStart(2, '0')}`;

  return (
    <motion.div className="page" initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -20 }} transition={{ duration: 0.3 }}>
      <div className="page-header">
        <p className="section-subtitle">Post-Class</p>
        <h1 className="gradient-text">Check-in</h1>
        <p>Log what you covered after each class to track your progress automatically.</p>
      </div>

      {/* Today's Classes */}
      <h3 className="section-title">Today's Classes — {todayName}</h3>

      {todayClasses.length === 0 ? (
        <div className="empty-state">
          <div className="empty-icon">📅</div>
          <h3>{timetable.length === 0 ? 'No classes set up' : `No classes on ${todayName}`}</h3>
          <p>{timetable.length === 0 ? 'Add your timetable first to start checking in after classes.' : 'Enjoy your free day! Check back when you have classes.'}</p>
        </div>
      ) : (
        <div className="flex-col" style={{ gap: 'var(--space-md)', marginBottom: 'var(--space-2xl)' }}>
          {todayClasses.map((slot, i) => {
            const subj = getSubject(slot.subjectId);
            const checked = isCheckedIn(slot.id);
            const isPast = currentTime > slot.endTime;
            const isCurrent = currentTime >= slot.startTime && currentTime <= slot.endTime;

            return (
              <motion.div
                key={slot.id}
                className="glass-card"
                initial={{ opacity: 0, x: -20 }}
                animate={{ opacity: 1, x: 0 }}
                transition={{ delay: 0.08 * i }}
                style={{
                  borderLeft: `4px solid ${checked ? 'var(--accent-emerald)' : subj?.color || 'var(--accent-cyan)'}`,
                  background: checked ? 'rgba(52, 211, 153, 0.05)' : undefined,
                }}
              >
                <div className="flex-between">
                  <div className="flex-row">
                    <div style={{
                      width: 42, height: 42, borderRadius: 'var(--radius-md)',
                      background: checked ? 'var(--accent-emerald-dim)' : `${subj?.color}22`,
                      display: 'flex', alignItems: 'center', justifyContent: 'center',
                    }}>
                      {checked ? <CheckCircle2 size={22} style={{ color: 'var(--accent-emerald)' }} /> : <Clock size={22} style={{ color: subj?.color }} />}
                    </div>
                    <div>
                      <div style={{ fontWeight: 600, color: subj?.color }}>{subj?.name || 'Unknown'}</div>
                      <div className="text-xs" style={{ color: 'var(--text-tertiary)' }}>
                        {slot.startTime} – {slot.endTime}
                        {slot.room && ` · ${slot.room}`}
                        {isCurrent && <span className="badge badge-emerald" style={{ marginLeft: '8px' }}>Now</span>}
                      </div>
                    </div>
                  </div>
                  {checked ? (
                    <span className="badge badge-emerald">✓ Checked In</span>
                  ) : isPast || isCurrent ? (
                    <button className="btn btn-primary btn-sm" onClick={() => startCheckIn(slot)}>
                      Check In <ArrowRight size={14} />
                    </button>
                  ) : (
                    <span className="badge" style={{ background: 'var(--glass-bg)', color: 'var(--text-tertiary)' }}>Upcoming</span>
                  )}
                </div>
              </motion.div>
            );
          })}
        </div>
      )}

      {/* Check-In Form */}
      <AnimatePresence>
        {activeCheckIn && (
          <motion.div className="modal-overlay" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} onClick={() => setActiveCheckIn(null)}>
            <motion.div className="modal" initial={{ scale: 0.9, opacity: 0 }} animate={{ scale: 1, opacity: 1 }} exit={{ scale: 0.9, opacity: 0 }} onClick={e => e.stopPropagation()} style={{ maxWidth: '500px' }}>
              <div className="modal-header">
                <h3>Check-in: {getSubject(activeCheckIn.subjectId)?.name}</h3>
                <button className="modal-close" onClick={() => setActiveCheckIn(null)}>✕</button>
              </div>

              <p style={{ color: 'var(--text-secondary)', marginBottom: 'var(--space-lg)', fontSize: '0.9rem' }}>
                Select the topics you covered in this class:
              </p>

              {getSubjectTopics(activeCheckIn.subjectId).length === 0 ? (
                <div style={{ padding: 'var(--space-lg)', textAlign: 'center', color: 'var(--text-tertiary)' }}>
                  All topics completed, or no topics added yet for this subject!
                </div>
              ) : (
                <div className="flex-col gap-sm" style={{ maxHeight: '300px', overflowY: 'auto', marginBottom: 'var(--space-lg)' }}>
                  {getSubjectTopics(activeCheckIn.subjectId).map(topic => (
                    <label key={topic.id} className="form-checkbox" style={{
                      padding: '10px 14px', borderRadius: 'var(--radius-md)',
                      background: selectedTopics.includes(topic.id) ? 'var(--accent-cyan-dim)' : 'var(--glass-bg)',
                      border: `1px solid ${selectedTopics.includes(topic.id) ? 'rgba(34,211,238,0.2)' : 'var(--glass-border)'}`,
                      cursor: 'pointer', transition: 'all 0.15s',
                    }}>
                      <input type="checkbox" checked={selectedTopics.includes(topic.id)} onChange={() => toggleTopicSelection(topic.id)} />
                      <span style={{ fontSize: '0.9rem' }}>{topic.name}</span>
                    </label>
                  ))}
                </div>
              )}

              <div className="form-group">
                <label className="form-label">Notes (optional)</label>
                <textarea className="form-textarea" placeholder="Any additional notes about today's class..." value={notes} onChange={e => setNotes(e.target.value)} style={{ minHeight: '80px' }} />
              </div>

              <div className="modal-actions">
                <button className="btn btn-secondary" onClick={() => setActiveCheckIn(null)}>Cancel</button>
                <button className="btn btn-primary" onClick={submitCheckIn}>
                  <Check size={16} /> Complete Check-In
                </button>
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Recent History */}
      {recentCheckins.length > 0 && (
        <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.3 }}>
          <h3 className="section-title" style={{ marginTop: 'var(--space-xl)' }}>Recent Check-ins</h3>
          <div className="flex-col gap-sm">
            {recentCheckins.map((ci, i) => {
              const subj = getSubject(ci.subjectId);
              const coveredTopics = topics.filter(t => ci.topicsCovered?.includes(t.id));
              return (
                <motion.div key={ci.id} className="glass-card" style={{ padding: '14px 18px' }} initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ delay: 0.05 * i }}>
                  <div className="flex-between" style={{ marginBottom: '6px' }}>
                    <div className="flex-row gap-sm">
                      <div style={{ width: 8, height: 8, borderRadius: '50%', background: subj?.color || 'var(--accent-cyan)' }} />
                      <span style={{ fontWeight: 600, fontSize: '0.88rem', color: subj?.color }}>{subj?.name || 'Unknown'}</span>
                    </div>
                    <span className="text-xs" style={{ color: 'var(--text-tertiary)' }}>
                      {new Date(ci.date).toLocaleDateString('en-US', { month: 'short', day: 'numeric', hour: '2-digit', minute: '2-digit' })}
                    </span>
                  </div>
                  {coveredTopics.length > 0 && (
                    <div style={{ display: 'flex', flexWrap: 'wrap', gap: '6px', marginTop: '6px' }}>
                      {coveredTopics.map(t => (
                        <span key={t.id} className="badge badge-cyan">{t.name}</span>
                      ))}
                    </div>
                  )}
                  {ci.notes && <p className="text-sm mt-sm" style={{ color: 'var(--text-tertiary)' }}>{ci.notes}</p>}
                </motion.div>
              );
            })}
          </div>
        </motion.div>
      )}
    </motion.div>
  );
}
