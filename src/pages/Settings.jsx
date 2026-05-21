import { useState } from 'react';
import { motion } from 'framer-motion';
import { Settings, Key, Download, Upload, Trash2, CheckCircle2, AlertTriangle, ExternalLink } from 'lucide-react';
import { useApp } from '../context/AppContext';
import db from '../db';

export default function SettingsPage() {
  const { aiReady, setApiKey } = useApp();
  const [apiKeyInput, setApiKeyInput] = useState(localStorage.getItem('syllabot_gemini_key') || 'AIzaSyCAoOnna-faAQi_b3dwPGR79iIu7-j1AuQ');
  const [saved, setSaved] = useState(false);
  const [showKey, setShowKey] = useState(false);
  const [importStatus, setImportStatus] = useState('');

  const handleSaveKey = () => {
    const success = setApiKey(apiKeyInput.trim());
    setSaved(true);
    setTimeout(() => setSaved(false), 3000);
  };

  const handleExport = async () => {
    const data = {
      subjects: await db.subjects.toArray(),
      topics: await db.topics.toArray(),
      timetable: await db.timetable.toArray(),
      checkins: await db.checkins.toArray(),
      studyPlans: await db.studyPlans.toArray(),
      assignments: await db.assignments.toArray(),
      exams: await db.exams.toArray(),
      notes: await db.notes.toArray(),
      chatMessages: await db.chatMessages.toArray(),
      streaks: await db.streaks.toArray(),
      exportedAt: new Date().toISOString(),
    };

    const blob = new Blob([JSON.stringify(data, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `syllabot-backup-${new Date().toISOString().split('T')[0]}.json`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const handleImport = async (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    try {
      const text = await file.text();
      const data = JSON.parse(text);

      if (data.subjects) { await db.subjects.clear(); await db.subjects.bulkAdd(data.subjects); }
      if (data.topics) { await db.topics.clear(); await db.topics.bulkAdd(data.topics); }
      if (data.timetable) { await db.timetable.clear(); await db.timetable.bulkAdd(data.timetable); }
      if (data.checkins) { await db.checkins.clear(); await db.checkins.bulkAdd(data.checkins); }
      if (data.studyPlans) { await db.studyPlans.clear(); await db.studyPlans.bulkAdd(data.studyPlans); }
      if (data.assignments) { await db.assignments.clear(); await db.assignments.bulkAdd(data.assignments); }
      if (data.exams) { await db.exams.clear(); await db.exams.bulkAdd(data.exams); }
      if (data.notes) { await db.notes.clear(); await db.notes.bulkAdd(data.notes); }
      if (data.streaks) { await db.streaks.clear(); await db.streaks.bulkAdd(data.streaks); }

      setImportStatus('success');
      setTimeout(() => setImportStatus(''), 3000);
    } catch (err) {
      console.error('Import failed:', err);
      setImportStatus('error');
      setTimeout(() => setImportStatus(''), 3000);
    }
    e.target.value = '';
  };

  const handleReset = async () => {
    if (!window.confirm('Are you sure you want to delete ALL data? This cannot be undone.')) return;
    if (!window.confirm('Really? This will erase everything — subjects, progress, notes, everything.')) return;
    await db.subjects.clear();
    await db.topics.clear();
    await db.timetable.clear();
    await db.checkins.clear();
    await db.studyPlans.clear();
    await db.assignments.clear();
    await db.exams.clear();
    await db.notes.clear();
    await db.chatMessages.clear();
    await db.streaks.clear();
    localStorage.removeItem('syllabot_gemini_key');
    window.location.reload();
  };

  return (
    <motion.div className="page" initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -20 }} transition={{ duration: 0.3 }}>
      <div className="page-header">
        <p className="section-subtitle">Configuration</p>
        <h1 className="gradient-text">Settings</h1>
      </div>

      <div style={{ maxWidth: '640px' }}>
        {/* AI API Key */}
        <motion.div className="glass-card" style={{ marginBottom: 'var(--space-lg)' }} initial={{ opacity: 0, y: 15 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.1 }}>
          <div className="flex-row mb-md" style={{ gap: '12px' }}>
            <div style={{ width: 40, height: 40, borderRadius: 'var(--radius-md)', background: 'var(--accent-violet-dim)', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
              <Key size={20} style={{ color: 'var(--accent-violet)' }} />
            </div>
            <div>
              <div style={{ fontWeight: 600 }}>Google Gemini API Key</div>
              <div className="text-xs" style={{ color: 'var(--text-tertiary)' }}>
                Free tier — no credit card needed
              </div>
            </div>
            <div style={{ marginLeft: 'auto' }}>
              {aiReady ? (
                <span className="badge badge-emerald"><CheckCircle2 size={12} /> Connected</span>
              ) : (
                <span className="badge badge-amber"><AlertTriangle size={12} /> Not Set</span>
              )}
            </div>
          </div>

          <div className="flex-row" style={{ marginBottom: 'var(--space-md)' }}>
            <input
              className="form-input"
              type={showKey ? 'text' : 'password'}
              placeholder="Enter your Gemini API key..."
              value={apiKeyInput}
              onChange={e => setApiKeyInput(e.target.value)}
              style={{ flex: 1 }}
            />
            <button className="btn btn-ghost btn-sm" onClick={() => setShowKey(s => !s)}>
              {showKey ? 'Hide' : 'Show'}
            </button>
          </div>

          <div className="flex-row" style={{ justifyContent: 'space-between' }}>
            <a
              href="https://aistudio.google.com/apikey"
              target="_blank"
              rel="noopener noreferrer"
              className="btn btn-ghost btn-sm"
              style={{ fontSize: '0.78rem' }}
            >
              Get Free API Key <ExternalLink size={12} />
            </a>
            <button className="btn btn-primary btn-sm" onClick={handleSaveKey}>
              {saved ? <><CheckCircle2 size={14} /> Saved!</> : 'Save Key'}
            </button>
          </div>
        </motion.div>

        {/* Data Management */}
        <motion.div className="glass-card" style={{ marginBottom: 'var(--space-lg)' }} initial={{ opacity: 0, y: 15 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.2 }}>
          <h3 style={{ fontFamily: 'var(--font-heading)', marginBottom: 'var(--space-lg)' }}>Data Management</h3>

          <div className="flex-col" style={{ gap: 'var(--space-md)' }}>
            <div className="flex-between" style={{ padding: '12px 16px', background: 'var(--glass-bg)', borderRadius: 'var(--radius-md)', border: '1px solid var(--glass-border)' }}>
              <div>
                <div style={{ fontWeight: 600, fontSize: '0.9rem' }}>Export Data</div>
                <p className="text-xs" style={{ color: 'var(--text-tertiary)' }}>Download all your data as a JSON backup</p>
              </div>
              <button className="btn btn-secondary btn-sm" onClick={handleExport}>
                <Download size={14} /> Export
              </button>
            </div>

            <div className="flex-between" style={{ padding: '12px 16px', background: 'var(--glass-bg)', borderRadius: 'var(--radius-md)', border: '1px solid var(--glass-border)' }}>
              <div>
                <div style={{ fontWeight: 600, fontSize: '0.9rem' }}>Import Data</div>
                <p className="text-xs" style={{ color: 'var(--text-tertiary)' }}>Restore from a previously exported backup</p>
              </div>
              <label className="btn btn-secondary btn-sm" style={{ cursor: 'pointer' }}>
                <Upload size={14} /> Import
                <input type="file" accept=".json" onChange={handleImport} style={{ display: 'none' }} />
              </label>
            </div>

            {importStatus && (
              <div className={`badge ${importStatus === 'success' ? 'badge-emerald' : 'badge-red'}`} style={{ padding: '8px 14px', fontSize: '0.85rem' }}>
                {importStatus === 'success' ? '✓ Data imported successfully!' : '✕ Import failed. Check file format.'}
              </div>
            )}
          </div>
        </motion.div>

        {/* Danger Zone */}
        <motion.div className="glass-card" style={{ borderColor: 'rgba(248, 113, 113, 0.2)' }} initial={{ opacity: 0, y: 15 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.3 }}>
          <h3 style={{ fontFamily: 'var(--font-heading)', color: 'var(--accent-red)', marginBottom: 'var(--space-md)' }}>Danger Zone</h3>
          <p className="text-sm" style={{ color: 'var(--text-tertiary)', marginBottom: 'var(--space-lg)' }}>
            This will permanently delete all your data including subjects, progress, notes, and settings.
          </p>
          <button className="btn btn-danger" onClick={handleReset}>
            <Trash2 size={16} /> Reset All Data
          </button>
        </motion.div>

        {/* About */}
        <motion.div style={{ marginTop: 'var(--space-2xl)', textAlign: 'center' }} initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ delay: 0.4 }}>
          <p className="text-sm" style={{ color: 'var(--text-tertiary)' }}>
            <span className="gradient-text" style={{ fontFamily: 'var(--font-heading)', fontSize: '1.1rem' }}>Syllabot</span>
            <br />
            Your AI-powered study companion
            <br />
            <span className="text-xs">All data stored locally in your browser</span>
          </p>
        </motion.div>
      </div>
    </motion.div>
  );
}
