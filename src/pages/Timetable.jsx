import { useState, useMemo } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { useLiveQuery } from 'dexie-react-hooks';
import { Plus, X, Clock, MapPin, Trash2, Edit2 } from 'lucide-react';
import { useApp } from '../context/AppContext';
import db, { DAYS, DAYS_SHORT } from '../db';

const TIME_SLOTS = [];
for (let h = 8; h <= 20; h++) {
  TIME_SLOTS.push(`${String(h).padStart(2, '0')}:00`);
}

export default function Timetable() {
  const { subjects } = useApp();
  const timetable = useLiveQuery(() => db.timetable.toArray()) || [];
  const [showModal, setShowModal] = useState(false);
  const [editingId, setEditingId] = useState(null);
  const [form, setForm] = useState({ subjectId: '', day: 'Monday', startTime: '09:00', endTime: '10:00', room: '' });

  const todayName = DAYS[new Date().getDay() === 0 ? 6 : new Date().getDay() - 1];

  const openAdd = () => {
    setEditingId(null);
    setForm({ subjectId: subjects[0]?.id || '', day: 'Monday', startTime: '09:00', endTime: '10:00', room: '' });
    setShowModal(true);
  };

  const openEdit = (slot) => {
    setEditingId(slot.id);
    setForm({ subjectId: slot.subjectId, day: slot.day, startTime: slot.startTime, endTime: slot.endTime, room: slot.room || '' });
    setShowModal(true);
  };

  const handleSave = async () => {
    if (!form.subjectId || !form.day || !form.startTime || !form.endTime) return;
    if (editingId) {
      await db.timetable.update(editingId, { ...form });
    } else {
      await db.timetable.add({ ...form });
    }
    setShowModal(false);
  };

  const handleDelete = async (id) => {
    await db.timetable.delete(id);
  };

  const getSubject = (id) => subjects.find(s => s.id === id);

  // Group by day
  const slotsByDay = useMemo(() => {
    const map = {};
    DAYS.forEach(d => { map[d] = []; });
    timetable.forEach(slot => {
      if (map[slot.day]) map[slot.day].push(slot);
    });
    Object.values(map).forEach(arr => arr.sort((a, b) => a.startTime.localeCompare(b.startTime)));
    return map;
  }, [timetable]);

  return (
    <motion.div className="page" initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -20 }} transition={{ duration: 0.3 }}>
      <div className="page-header">
        <div className="flex-between">
          <div>
            <p className="section-subtitle">Weekly Schedule</p>
            <h1 className="gradient-text">Timetable</h1>
          </div>
          <button className="btn btn-primary" onClick={openAdd} disabled={subjects.length === 0}>
            <Plus size={18} /> Add Class
          </button>
        </div>
        {subjects.length === 0 && (
          <p style={{ color: 'var(--accent-amber)', marginTop: '8px', fontSize: '0.85rem' }}>
            ⚠️ Add subjects in the Syllabus page first before adding classes.
          </p>
        )}
      </div>

      {timetable.length === 0 ? (
        <div className="empty-state">
          <div className="empty-icon">📅</div>
          <h3>No classes yet</h3>
          <p>Add your weekly class schedule to get started with check-ins and study plans.</p>
          <button className="btn btn-primary" onClick={openAdd} disabled={subjects.length === 0}>
            <Plus size={18} /> Add Your First Class
          </button>
        </div>
      ) : (
        <div style={{ display: 'flex', gap: 'var(--space-md)', overflowX: 'auto', paddingBottom: 'var(--space-md)' }}>
          {DAYS.map((day, di) => (
            <motion.div
              key={day}
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: 0.05 * di }}
              style={{ flex: '1 0 140px', minWidth: 140 }}
            >
              <div style={{
                textAlign: 'center', padding: '10px', marginBottom: '8px',
                fontSize: '0.8rem', fontWeight: 700, textTransform: 'uppercase',
                letterSpacing: '0.06em',
                color: day === todayName ? 'var(--accent-cyan)' : 'var(--text-tertiary)',
                background: day === todayName ? 'var(--accent-cyan-dim)' : 'transparent',
                borderRadius: 'var(--radius-md)',
              }}>
                {DAYS_SHORT[di]}
                {day === todayName && <div style={{ fontSize: '0.65rem', fontWeight: 500, marginTop: '2px' }}>Today</div>}
              </div>

              <div className="flex-col gap-sm">
                {slotsByDay[day].length === 0 ? (
                  <div style={{
                    padding: 'var(--space-xl) var(--space-sm)', textAlign: 'center',
                    color: 'var(--text-tertiary)', fontSize: '0.75rem', opacity: 0.5,
                    border: '1px dashed var(--glass-border)', borderRadius: 'var(--radius-md)',
                  }}>
                    No classes
                  </div>
                ) : (
                  slotsByDay[day].map((slot, si) => {
                    const subj = getSubject(slot.subjectId);
                    return (
                      <motion.div
                        key={slot.id}
                        className="glass-card"
                        initial={{ opacity: 0, scale: 0.95 }}
                        animate={{ opacity: 1, scale: 1 }}
                        transition={{ delay: 0.05 * di + 0.03 * si }}
                        style={{
                          padding: '12px',
                          borderLeft: `3px solid ${subj?.color || 'var(--accent-cyan)'}`,
                          cursor: 'pointer',
                          position: 'relative',
                        }}
                        whileHover={{ scale: 1.03 }}
                      >
                        <div style={{ fontWeight: 600, fontSize: '0.82rem', color: subj?.color || 'var(--text-primary)', marginBottom: '4px' }}>
                          {subj?.name || 'Unknown'}
                          {subj?.courseCode && <span style={{ display: 'block', fontSize: '0.68rem', opacity: 0.6, fontWeight: 500 }}>{subj.courseCode}</span>}
                        </div>
                        <div className="text-xs" style={{ color: 'var(--text-tertiary)' }}>
                          <Clock size={10} style={{ display: 'inline', verticalAlign: 'middle' }} /> {slot.startTime}–{slot.endTime}
                        </div>
                        {slot.room && (
                          <div className="text-xs" style={{ color: 'var(--text-tertiary)', marginTop: '2px' }}>
                            <MapPin size={10} style={{ display: 'inline', verticalAlign: 'middle' }} /> {slot.room}
                          </div>
                        )}
                        <div style={{ display: 'flex', gap: '4px', marginTop: '8px' }}>
                          <button className="btn btn-ghost btn-sm" style={{ padding: '4px 6px', fontSize: '0.7rem' }} onClick={(e) => { e.stopPropagation(); openEdit(slot); }}>
                            <Edit2 size={12} />
                          </button>
                          <button className="btn btn-ghost btn-sm" style={{ padding: '4px 6px', color: 'var(--accent-red)' }} onClick={(e) => { e.stopPropagation(); handleDelete(slot.id); }}>
                            <Trash2 size={12} />
                          </button>
                        </div>
                      </motion.div>
                    );
                  })
                )}
              </div>
            </motion.div>
          ))}
        </div>
      )}

      {/* Add/Edit Modal */}
      <AnimatePresence>
        {showModal && (
          <motion.div className="modal-overlay" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} onClick={() => setShowModal(false)}>
            <motion.div className="modal" initial={{ scale: 0.9, opacity: 0 }} animate={{ scale: 1, opacity: 1 }} exit={{ scale: 0.9, opacity: 0 }} onClick={e => e.stopPropagation()}>
              <div className="modal-header">
                <h3>{editingId ? 'Edit Class' : 'Add Class'}</h3>
                <button className="modal-close" onClick={() => setShowModal(false)}><X size={16} /></button>
              </div>

              <div className="form-group">
                <label className="form-label">Subject</label>
                <select className="form-select" value={form.subjectId} onChange={e => setForm(f => ({ ...f, subjectId: Number(e.target.value) }))}>
                  <option value="">Select subject...</option>
                  {subjects.map(s => <option key={s.id} value={s.id}>{s.name}</option>)}
                </select>
              </div>

              <div className="form-group">
                <label className="form-label">Day</label>
                <select className="form-select" value={form.day} onChange={e => setForm(f => ({ ...f, day: e.target.value }))}>
                  {DAYS.map(d => <option key={d} value={d}>{d}</option>)}
                </select>
              </div>

              <div className="grid-2">
                <div className="form-group">
                  <label className="form-label">Start Time</label>
                  <input type="time" className="form-input" value={form.startTime} onChange={e => setForm(f => ({ ...f, startTime: e.target.value }))} />
                </div>
                <div className="form-group">
                  <label className="form-label">End Time</label>
                  <input type="time" className="form-input" value={form.endTime} onChange={e => setForm(f => ({ ...f, endTime: e.target.value }))} />
                </div>
              </div>

              <div className="form-group">
                <label className="form-label">Room / Location (optional)</label>
                <input className="form-input" placeholder="e.g. Room 204, Lab B..." value={form.room} onChange={e => setForm(f => ({ ...f, room: e.target.value }))} />
              </div>

              <div className="modal-actions">
                <button className="btn btn-secondary" onClick={() => setShowModal(false)}>Cancel</button>
                <button className="btn btn-primary" onClick={handleSave}>{editingId ? 'Update' : 'Add Class'}</button>
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </motion.div>
  );
}
