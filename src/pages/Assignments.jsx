import { useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { useLiveQuery } from 'dexie-react-hooks';
import { Plus, X, ClipboardList, Calendar, AlertTriangle, CheckCircle2, Clock, Sparkles, Loader2, Trash2 } from 'lucide-react';
import { useApp } from '../context/AppContext';
import db from '../db';
import { isGeminiReady, generateAssignmentHelp } from '../services/gemini';

const PRIORITIES = [
  { value: 'urgent', label: 'Urgent', color: 'var(--accent-red)', bg: 'var(--accent-red-dim)' },
  { value: 'normal', label: 'Normal', color: 'var(--accent-amber)', bg: 'var(--accent-amber-dim)' },
  { value: 'low', label: 'Low', color: 'var(--accent-emerald)', bg: 'var(--accent-emerald-dim)' },
];

const STATUSES = [
  { value: 'pending', label: 'Pending', color: 'var(--text-tertiary)' },
  { value: 'in-progress', label: 'In Progress', color: 'var(--accent-cyan)' },
  { value: 'completed', label: 'Completed', color: 'var(--accent-emerald)' },
];

function renderMarkdown(text) {
  if (!text) return '';
  return text
    .replace(/## (.*)/g, '<h3 style="margin: 14px 0 6px; font-family: var(--font-heading); color: var(--text-primary);">$1</h3>')
    .replace(/### (.*)/g, '<h4 style="margin: 10px 0 4px; color: var(--accent-cyan); font-size: 0.95rem;">$1</h4>')
    .replace(/\*\*(.*?)\*\*/g, '<strong style="color: var(--text-primary);">$1</strong>')
    .replace(/^\- (.*)$/gm, '<li style="margin: 3px 0;">$1</li>')
    .replace(/^\d+\. (.*)$/gm, '<li style="margin: 3px 0;">$1</li>')
    .replace(/\n/g, '<br/>');
}

export default function Assignments() {
  const { subjects, aiReady } = useApp();
  const assignments = useLiveQuery(() => db.assignments.toArray()) || [];
  const [showModal, setShowModal] = useState(false);
  const [form, setForm] = useState({ subjectId: '', title: '', description: '', deadline: '', priority: 'normal' });
  const [filter, setFilter] = useState('all');
  const [aiHelp, setAiHelp] = useState(null);
  const [aiLoading, setAiLoading] = useState(null);
  const [aiResult, setAiResult] = useState('');

  const getSubject = (id) => subjects.find(s => s.id === id);

  const handleAdd = async () => {
    if (!form.title.trim() || !form.subjectId) return;
    await db.assignments.add({
      ...form,
      subjectId: Number(form.subjectId),
      status: 'pending',
    });
    setForm({ subjectId: '', title: '', description: '', deadline: '', priority: 'normal' });
    setShowModal(false);
  };

  const updateStatus = async (id, status) => {
    await db.assignments.update(id, { status });
  };

  const deleteAssignment = async (id) => {
    await db.assignments.delete(id);
  };

  const getAiHelp = async (assignment) => {
    if (!isGeminiReady()) return;
    setAiHelp(assignment.id);
    setAiLoading(assignment.id);
    setAiResult('');
    try {
      const subj = getSubject(assignment.subjectId);
      const result = await generateAssignmentHelp(assignment.title, assignment.description, subj?.name || 'General');
      setAiResult(result);
    } catch (err) {
      setAiResult('Failed to get AI help: ' + err.message);
    }
    setAiLoading(null);
  };

  const filtered = assignments
    .filter(a => filter === 'all' || a.status === filter)
    .sort((a, b) => {
      if (a.status === 'completed' && b.status !== 'completed') return 1;
      if (a.status !== 'completed' && b.status === 'completed') return -1;
      const pa = { urgent: 0, normal: 1, low: 2 };
      return (pa[a.priority] || 1) - (pa[b.priority] || 1);
    });

  const daysUntil = (date) => {
    if (!date) return null;
    return Math.ceil((new Date(date) - new Date()) / (1000 * 60 * 60 * 24));
  };

  return (
    <motion.div className="page" initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -20 }} transition={{ duration: 0.3 }}>
      <div className="page-header">
        <div className="flex-between">
          <div>
            <p className="section-subtitle">Track & Complete</p>
            <h1 className="gradient-text">Assignments</h1>
          </div>
          <button className="btn btn-primary" onClick={() => setShowModal(true)}>
            <Plus size={18} /> Add Assignment
          </button>
        </div>
      </div>

      {/* Filters */}
      <div className="flex-row gap-sm mb-lg" style={{ flexWrap: 'wrap' }}>
        {['all', 'pending', 'in-progress', 'completed'].map(f => (
          <button key={f} className={`btn ${filter === f ? 'btn-primary' : 'btn-secondary'} btn-sm`} onClick={() => setFilter(f)}>
            {f === 'all' ? 'All' : f === 'in-progress' ? 'In Progress' : f.charAt(0).toUpperCase() + f.slice(1)}
          </button>
        ))}
      </div>

      {filtered.length === 0 ? (
        <div className="empty-state">
          <div className="empty-icon">📋</div>
          <h3>{assignments.length === 0 ? 'No assignments yet' : 'No matching assignments'}</h3>
          <p>Add your assignments to track deadlines and get AI help.</p>
          <button className="btn btn-primary" onClick={() => setShowModal(true)}>
            <Plus size={18} /> Add Assignment
          </button>
        </div>
      ) : (
        <div className="flex-col" style={{ gap: 'var(--space-md)' }}>
          {filtered.map((asn, i) => {
            const subj = getSubject(asn.subjectId);
            const days = daysUntil(asn.deadline);
            const priority = PRIORITIES.find(p => p.value === asn.priority) || PRIORITIES[1];
            const isOverdue = days !== null && days < 0 && asn.status !== 'completed';

            return (
              <motion.div
                key={asn.id}
                className="glass-card"
                initial={{ opacity: 0, y: 15 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: 0.05 * i }}
                style={{
                  borderLeft: `4px solid ${asn.status === 'completed' ? 'var(--accent-emerald)' : priority.color}`,
                  opacity: asn.status === 'completed' ? 0.6 : 1,
                }}
              >
                <div className="flex-between" style={{ marginBottom: '8px' }}>
                  <div>
                    <div className="flex-row gap-sm" style={{ marginBottom: '4px' }}>
                      <span style={{ fontWeight: 600, fontSize: '1rem', textDecoration: asn.status === 'completed' ? 'line-through' : 'none' }}>
                        {asn.title}
                      </span>
                      <span className="badge" style={{ background: priority.bg, color: priority.color }}>{priority.label}</span>
                      {isOverdue && <span className="badge badge-red">Overdue</span>}
                    </div>
                    <div className="text-xs" style={{ color: 'var(--text-tertiary)' }}>
                      {subj && <><span style={{ color: subj.color }}>{subj.name}</span> · </>}
                      {asn.deadline && (
                        <>
                          <Calendar size={11} style={{ display: 'inline', verticalAlign: 'middle' }} /> {new Date(asn.deadline).toLocaleDateString()}
                          {days !== null && days >= 0 && <span> · {days === 0 ? 'Due today' : `${days}d left`}</span>}
                        </>
                      )}
                    </div>
                  </div>
                  <div className="flex-row gap-sm">
                    <select
                      className="form-select"
                      value={asn.status}
                      onChange={e => updateStatus(asn.id, e.target.value)}
                      style={{ padding: '6px 30px 6px 10px', fontSize: '0.78rem', width: 'auto' }}
                    >
                      {STATUSES.map(s => <option key={s.value} value={s.value}>{s.label}</option>)}
                    </select>
                    <button className="btn btn-ghost btn-icon" onClick={() => deleteAssignment(asn.id)} style={{ color: 'var(--text-tertiary)' }}>
                      <Trash2 size={16} />
                    </button>
                  </div>
                </div>

                {asn.description && (
                  <p className="text-sm" style={{ color: 'var(--text-secondary)', marginBottom: '10px' }}>{asn.description}</p>
                )}

                {/* AI Help */}
                {aiReady && asn.status !== 'completed' && (
                  <div style={{ marginTop: '8px' }}>
                    {aiHelp !== asn.id ? (
                      <button className="btn btn-secondary btn-sm" onClick={() => getAiHelp(asn)}>
                        <Sparkles size={14} /> AI Help
                      </button>
                    ) : (
                      <motion.div
                        initial={{ opacity: 0, height: 0 }}
                        animate={{ opacity: 1, height: 'auto' }}
                        style={{ marginTop: '12px', padding: '16px', background: 'rgba(167,139,250,0.06)', borderRadius: 'var(--radius-md)', border: '1px solid rgba(167,139,250,0.15)' }}
                      >
                        {aiLoading === asn.id ? (
                          <div className="flex-row" style={{ justifyContent: 'center', padding: '20px' }}>
                            <Loader2 size={20} style={{ animation: 'spin 0.6s linear infinite', color: 'var(--accent-violet)' }} />
                            <span style={{ color: 'var(--accent-violet)' }}>Analyzing assignment...</span>
                          </div>
                        ) : (
                          <>
                            <div className="flex-between mb-md">
                              <span style={{ fontSize: '0.85rem', fontWeight: 600, color: 'var(--accent-violet)' }}>✨ AI Analysis</span>
                              <button className="btn btn-ghost btn-sm" onClick={() => setAiHelp(null)}>Close</button>
                            </div>
                            <div
                              style={{ fontSize: '0.88rem', lineHeight: 1.7, color: 'var(--text-secondary)' }}
                              dangerouslySetInnerHTML={{ __html: renderMarkdown(aiResult) }}
                            />
                          </>
                        )}
                      </motion.div>
                    )}
                  </div>
                )}
              </motion.div>
            );
          })}
        </div>
      )}

      {/* Add Modal */}
      <AnimatePresence>
        {showModal && (
          <motion.div className="modal-overlay" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} onClick={() => setShowModal(false)}>
            <motion.div className="modal" initial={{ scale: 0.9, opacity: 0 }} animate={{ scale: 1, opacity: 1 }} exit={{ scale: 0.9, opacity: 0 }} onClick={e => e.stopPropagation()}>
              <div className="modal-header">
                <h3>Add Assignment</h3>
                <button className="modal-close" onClick={() => setShowModal(false)}><X size={16} /></button>
              </div>

              <div className="form-group">
                <label className="form-label">Title</label>
                <input className="form-input" placeholder="Assignment title..." value={form.title} onChange={e => setForm(f => ({ ...f, title: e.target.value }))} autoFocus />
              </div>

              <div className="form-group">
                <label className="form-label">Subject</label>
                <select className="form-select" value={form.subjectId} onChange={e => setForm(f => ({ ...f, subjectId: e.target.value }))}>
                  <option value="">Select subject...</option>
                  {subjects.map(s => <option key={s.id} value={s.id}>{s.name}</option>)}
                </select>
              </div>

              <div className="form-group">
                <label className="form-label">Description (optional)</label>
                <textarea className="form-textarea" placeholder="Describe the assignment..." value={form.description} onChange={e => setForm(f => ({ ...f, description: e.target.value }))} />
              </div>

              <div className="grid-2">
                <div className="form-group">
                  <label className="form-label">Deadline</label>
                  <input type="date" className="form-input" value={form.deadline} onChange={e => setForm(f => ({ ...f, deadline: e.target.value }))} />
                </div>
                <div className="form-group">
                  <label className="form-label">Priority</label>
                  <select className="form-select" value={form.priority} onChange={e => setForm(f => ({ ...f, priority: e.target.value }))}>
                    {PRIORITIES.map(p => <option key={p.value} value={p.value}>{p.label}</option>)}
                  </select>
                </div>
              </div>

              <div className="modal-actions">
                <button className="btn btn-secondary" onClick={() => setShowModal(false)}>Cancel</button>
                <button className="btn btn-primary" onClick={handleAdd}>Add Assignment</button>
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </motion.div>
  );
}
