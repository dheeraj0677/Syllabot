import { useState } from 'react';
import { motion } from 'framer-motion';
import { useLiveQuery } from 'dexie-react-hooks';
import { StickyNote, Sparkles, Loader2, Save, Trash2, BookOpen, FileText } from 'lucide-react';
import { useApp } from '../context/AppContext';
import db from '../db';
import { isGeminiReady, generateNotes } from '../services/gemini';
import { useNavigate } from 'react-router-dom';

function renderMarkdown(text) {
  if (!text) return '';
  return text
    .replace(/```(\w*)\n([\s\S]*?)```/g, '<pre style="background:rgba(0,0,0,0.3);padding:12px;border-radius:8px;overflow-x:auto;margin:8px 0;font-size:0.82rem;"><code>$2</code></pre>')
    .replace(/## (.*)/g, '<h3 style="margin: 16px 0 8px; font-family: var(--font-heading); color: var(--text-primary);">$1</h3>')
    .replace(/### (.*)/g, '<h4 style="margin: 12px 0 6px; color: var(--accent-cyan); font-size: 0.95rem;">$1</h4>')
    .replace(/\*\*(.*?)\*\*/g, '<strong style="color: var(--text-primary);">$1</strong>')
    .replace(/`([^`]+)`/g, '<code style="background:rgba(34,211,238,0.1);padding:2px 6px;border-radius:4px;font-size:0.85em;color:var(--accent-cyan);">$1</code>')
    .replace(/^\- (.*)$/gm, '<li style="margin: 3px 0;">$1</li>')
    .replace(/^\d+\. (.*)$/gm, '<li style="margin: 3px 0;">$1</li>')
    .replace(/\n/g, '<br/>');
}

export default function Notes() {
  const navigate = useNavigate();
  const { subjects, aiReady } = useApp();
  const topicsData = useLiveQuery(() => db.topics.toArray()) || [];
  const savedNotes = useLiveQuery(() => db.notes.orderBy('createdAt').reverse().toArray()) || [];
  const [selectedSubject, setSelectedSubject] = useState('');
  const [selectedTopic, setSelectedTopic] = useState('');
  const [generatedContent, setGeneratedContent] = useState('');
  const [loading, setLoading] = useState(false);
  const [viewingNote, setViewingNote] = useState(null);

  const subjectTopics = topicsData.filter(t => t.subjectId === Number(selectedSubject));
  const subject = subjects.find(s => s.id === Number(selectedSubject));
  const topic = topicsData.find(t => t.id === Number(selectedTopic));

  const handleGenerate = async () => {
    if (!subject || !topic) return;
    setLoading(true);
    setGeneratedContent('');
    try {
      const result = await generateNotes(subject.name, topic.name);
      setGeneratedContent(result);
    } catch (err) {
      setGeneratedContent(`❌ Error: ${err.message}`);
    }
    setLoading(false);
  };

  const handleSave = async () => {
    if (!generatedContent || !subject || !topic) return;
    await db.notes.add({
      subjectId: subject.id,
      topicId: topic.id,
      title: `${topic.name} — ${subject.name}`,
      content: generatedContent,
      createdAt: new Date().toISOString(),
    });
  };

  const deleteNote = async (id) => {
    await db.notes.delete(id);
    if (viewingNote?.id === id) setViewingNote(null);
  };

  const getSubject = (id) => subjects.find(s => s.id === id);

  if (!aiReady) {
    return (
      <motion.div className="page" initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -20 }} transition={{ duration: 0.3 }}>
        <div className="page-header">
          <p className="section-subtitle">AI-Powered</p>
          <h1 className="gradient-text">Notes Generator</h1>
        </div>
        <div className="empty-state">
          <div className="empty-icon">📝</div>
          <h3>AI Not Connected</h3>
          <p>Add your free Gemini API key in Settings to generate smart notes.</p>
          <button className="btn btn-primary" onClick={() => navigate('/settings')}>Go to Settings</button>
        </div>
      </motion.div>
    );
  }

  return (
    <motion.div className="page" initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -20 }} transition={{ duration: 0.3 }}>
      <div className="page-header">
        <p className="section-subtitle">AI-Powered</p>
        <h1 className="gradient-text">Notes Generator</h1>
        <p>Select a subject and topic to generate comprehensive study notes instantly.</p>
      </div>

      <div className="grid-2" style={{ gap: 'var(--space-xl)' }}>
        {/* Left: Generator */}
        <div>
          <div className="glass-card" style={{ marginBottom: 'var(--space-lg)', background: 'linear-gradient(135deg, rgba(34,211,238,0.06), rgba(167,139,250,0.04))' }}>
            <div className="grid-2" style={{ marginBottom: 'var(--space-lg)' }}>
              <div className="form-group" style={{ marginBottom: 0 }}>
                <label className="form-label">Subject</label>
                <select className="form-select" value={selectedSubject} onChange={e => { setSelectedSubject(e.target.value); setSelectedTopic(''); }}>
                  <option value="">Select subject...</option>
                  {subjects.map(s => <option key={s.id} value={s.id}>{s.name}</option>)}
                </select>
              </div>
              <div className="form-group" style={{ marginBottom: 0 }}>
                <label className="form-label">Topic</label>
                <select className="form-select" value={selectedTopic} onChange={e => setSelectedTopic(e.target.value)} disabled={!selectedSubject}>
                  <option value="">Select topic...</option>
                  {subjectTopics.map(t => <option key={t.id} value={t.id}>{t.name}</option>)}
                </select>
              </div>
            </div>

            <motion.button
              className="btn btn-primary btn-lg w-full"
              onClick={handleGenerate}
              disabled={loading || !selectedSubject || !selectedTopic}
              whileHover={{ scale: 1.02 }}
              whileTap={{ scale: 0.98 }}
            >
              {loading ? (
                <><Loader2 size={20} style={{ animation: 'spin 0.6s linear infinite' }} /> Generating Notes...</>
              ) : (
                <><Sparkles size={20} /> Generate Notes</>
              )}
            </motion.button>
          </div>

          {/* Generated Content */}
          {generatedContent && (
            <motion.div className="glass-card" initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }}>
              <div className="flex-between mb-md">
                <h3 style={{ fontFamily: 'var(--font-heading)', color: 'var(--accent-cyan)' }}>
                  {topic?.name}
                </h3>
                <button className="btn btn-secondary btn-sm" onClick={handleSave}>
                  <Save size={14} /> Save
                </button>
              </div>
              <div
                style={{ fontSize: '0.9rem', lineHeight: 1.75, color: 'var(--text-secondary)' }}
                dangerouslySetInnerHTML={{ __html: renderMarkdown(generatedContent) }}
              />
            </motion.div>
          )}
        </div>

        {/* Right: Saved Notes */}
        <div>
          <h3 className="section-title" style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
            <FileText size={20} /> Saved Notes
          </h3>

          {viewingNote ? (
            <motion.div className="glass-card" initial={{ opacity: 0 }} animate={{ opacity: 1 }}>
              <div className="flex-between mb-md">
                <div>
                  <h4 style={{ fontFamily: 'var(--font-heading)' }}>{viewingNote.title}</h4>
                  <p className="text-xs" style={{ color: 'var(--text-tertiary)', marginTop: '4px' }}>
                    {new Date(viewingNote.createdAt).toLocaleDateString()}
                  </p>
                </div>
                <button className="btn btn-ghost btn-sm" onClick={() => setViewingNote(null)}>Back</button>
              </div>
              <div
                style={{ fontSize: '0.88rem', lineHeight: 1.7, color: 'var(--text-secondary)' }}
                dangerouslySetInnerHTML={{ __html: renderMarkdown(viewingNote.content) }}
              />
            </motion.div>
          ) : savedNotes.length === 0 ? (
            <div className="glass-card" style={{ textAlign: 'center', padding: 'var(--space-2xl)' }}>
              <StickyNote size={32} style={{ opacity: 0.3, marginBottom: '12px' }} />
              <p style={{ color: 'var(--text-tertiary)' }}>No saved notes yet. Generate some!</p>
            </div>
          ) : (
            <div className="flex-col gap-sm">
              {savedNotes.map((note, i) => {
                const subj = getSubject(note.subjectId);
                return (
                  <motion.div
                    key={note.id}
                    className="glass-card"
                    style={{ padding: '14px 18px', cursor: 'pointer' }}
                    initial={{ opacity: 0, y: 10 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ delay: 0.05 * i }}
                    onClick={() => setViewingNote(note)}
                    whileHover={{ scale: 1.01 }}
                  >
                    <div className="flex-between">
                      <div>
                        <div style={{ fontWeight: 600, fontSize: '0.9rem' }}>{note.title}</div>
                        <div className="text-xs" style={{ color: 'var(--text-tertiary)', marginTop: '2px' }}>
                          <span style={{ color: subj?.color }}>{subj?.name}</span>
                          {' · '}
                          {new Date(note.createdAt).toLocaleDateString()}
                        </div>
                      </div>
                      <button className="btn btn-ghost btn-icon" onClick={e => { e.stopPropagation(); deleteNote(note.id); }} style={{ color: 'var(--text-tertiary)' }}>
                        <Trash2 size={14} />
                      </button>
                    </div>
                    <p className="text-xs mt-sm" style={{ color: 'var(--text-tertiary)' }}>
                      {note.content?.substring(0, 100)}...
                    </p>
                  </motion.div>
                );
              })}
            </div>
          )}
        </div>
      </div>
    </motion.div>
  );
}
