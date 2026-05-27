import { useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { useLiveQuery } from 'dexie-react-hooks';
import { Plus, X, ChevronDown, ChevronRight, BookOpen, Trash2, Check, Sparkles, Loader2, Upload } from 'lucide-react';
import { useApp } from '../context/AppContext';
import db, { SUBJECT_COLORS } from '../db';
import { isGeminiReady, generateResponse, parseSyllabusAndTimetableDoc, generateSubjectRecommendations } from '../services/gemini';

function renderMarkdown(text) {
  if (!text) return '';
  return text
    .replace(/## (.*)/g, '<h4 style="margin: 16px 0 8px; font-family: var(--font-heading); color: var(--text-primary);">$1</h4>')
    .replace(/### (.*)/g, '<h5 style="margin: 12px 0 6px; color: var(--accent-cyan); font-size: 0.95rem;">$1</h5>')
    .replace(/\*\*(.*?)\*\*/g, '<strong style="color: var(--text-primary);">$1</strong>')
    .replace(/`([^`]+)`/g, '<code style="background:rgba(34,211,238,0.1);padding:2px 6px;border-radius:4px;font-size:0.85em;color:var(--accent-cyan);">$1</code>')
    .replace(/^- (.*)$/gm, '<li style="margin: 3px 0; list-style-type: disc; margin-left: 20px;">$1</li>')
    .replace(/^\* (.*)$/gm, '<li style="margin: 3px 0; list-style-type: disc; margin-left: 20px;">$1</li>')
    .replace(/^\d+\. (.*)$/gm, '<li style="margin: 3px 0; list-style-type: decimal; margin-left: 20px;">$1</li>')
    .replace(/\n/g, '<br/>');
}

export default function Syllabus() {
  const { subjects, getSubjectProgress } = useApp();
  const topics = useLiveQuery(() => db.topics.toArray()) || [];
  const [showModal, setShowModal] = useState(false);
  const [expanded, setExpanded] = useState(null);
  const [newTopic, setNewTopic] = useState('');
  const [subjectForm, setSubjectForm] = useState({ name: '', color: SUBJECT_COLORS[0].value, teacher: '', courseCode: '' });
  const [generating, setGenerating] = useState(null);
  
  // Doc Upload states
  const [parsingDoc, setParsingDoc] = useState(null);
  const [parsedMessage, setParsedMessage] = useState(null);
  const [pastedText, setPastedText] = useState({}); // subjectId -> text string
  const [activeTab, setActiveTab] = useState({}); // subjectId -> 'upload' | 'paste'
  const [fetchingRecs, setFetchingRecs] = useState(null);

  const handleFetchRecommendations = async (subject) => {
    if (!isGeminiReady()) return;
    setFetchingRecs(subject.id);
    try {
      const subjTopics = topics.filter(t => t.subjectId === subject.id);
      const result = await generateSubjectRecommendations(subject.name, subject.courseCode, subjTopics);
      await db.subjects.update(subject.id, { recommendations: result });
    } catch (err) {
      console.error('Failed to fetch recommendations:', err);
      alert('Error fetching recommendations: ' + err.message);
    } finally {
      setFetchingRecs(null);
    }
  };

  // Read PDF text client-side via CDN-loaded PDF.js library
  const extractPdfText = async (file) => {
    const fileReader = new FileReader();
    return new Promise((resolve, reject) => {
      fileReader.onload = async function() {
        try {
          const typedarray = new Uint8Array(this.result);
          if (!window.pdfjsLib) {
            throw new Error("PDF.js library is not loaded. Check internet connection.");
          }
          window.pdfjsLib.GlobalWorkerOptions.workerSrc = 'https://cdnjs.cloudflare.com/ajax/libs/pdf.js/3.4.120/pdf.worker.min.js';
          const pdf = await window.pdfjsLib.getDocument(typedarray).promise;
          let fullText = '';
          for (let i = 1; i <= pdf.numPages; i++) {
            const page = await pdf.getPage(i);
            const textContent = await page.getTextContent();
            const pageText = textContent.items.map(item => item.str).join(' ');
            fullText += pageText + '\n';
          }
          resolve(fullText);
        } catch (err) {
          reject(err);
        }
      };
      fileReader.onerror = (err) => reject(err);
      fileReader.readAsArrayBuffer(file);
    });
  };

  const handleDocParse = async (subject, text) => {
    if (!text || !text.trim()) return;
    setParsingDoc(subject.id);
    setParsedMessage(null);
    try {
      const data = await parseSyllabusAndTimetableDoc(subject.name, subject.courseCode, text);
      
      let topicsAdded = 0;
      let slotsAdded = 0;

      // 1. Add topics
      if (data.topics && Array.isArray(data.topics)) {
        const existingCount = topics.filter(t => t.subjectId === subject.id).length;
        for (let i = 0; i < data.topics.length; i++) {
          const topicName = data.topics[i].trim();
          const duplicate = topics.some(t => t.subjectId === subject.id && t.name.toLowerCase() === topicName.toLowerCase());
          if (topicName && !duplicate) {
            await db.topics.add({
              subjectId: subject.id,
              name: topicName,
              completed: false,
              order: existingCount + topicsAdded
            });
            topicsAdded++;
          }
        }
      }

      // 2. Add timetable slots
      if (data.timetable && Array.isArray(data.timetable)) {
        for (const slot of data.timetable) {
          if (slot.day && slot.startTime && slot.endTime) {
            // Check for duplicate slot
            const timetableList = await db.timetable.toArray();
            const isDuplicateSlot = timetableList.some(s => 
              s.subjectId === subject.id && 
              s.day === slot.day && 
              s.startTime === slot.startTime && 
              s.endTime === slot.endTime
            );
            if (!isDuplicateSlot) {
              await db.timetable.add({
                subjectId: subject.id,
                day: slot.day,
                startTime: slot.startTime,
                endTime: slot.endTime,
                room: slot.room || ''
              });
              slotsAdded++;
            }
          }
        }
      }

      setParsedMessage({
        subjectId: subject.id,
        text: `✨ Successfully imported ${topicsAdded} topics and scheduled ${slotsAdded} class slots!`
      });

      // Clear pasted text
      setPastedText(prev => ({ ...prev, [subject.id]: '' }));

      // Clear message after 5 seconds
      setTimeout(() => {
        setParsedMessage(null);
      }, 5000);

    } catch (err) {
      console.error('Failed to parse syllabus doc:', err);
      alert('Error parsing document. Please check the format or verify your Gemini API key.');
    } finally {
      setParsingDoc(null);
    }
  };

  const handleFileUpload = async (subject, e) => {
    const file = e.target.files?.[0];
    if (!file) return;

    setParsingDoc(subject.id);
    try {
      let text = '';
      if (file.type === 'application/pdf' || file.name.endsWith('.pdf')) {
        text = await extractPdfText(file);
      } else {
        // Read text/md/json files
        text = await new Promise((resolve, reject) => {
          const reader = new FileReader();
          reader.onload = (evt) => resolve(evt.target.result);
          reader.onerror = (err) => reject(err);
          reader.readAsText(file);
        });
      }
      await handleDocParse(subject, text);
    } catch (err) {
      console.error(err);
      alert('Error reading file: ' + err.message);
      setParsingDoc(null);
    }
  };

  const handleAddSubject = async () => {
    if (!subjectForm.name.trim()) return;
    await db.subjects.add({ 
      name: subjectForm.name.trim(), 
      color: subjectForm.color, 
      teacher: subjectForm.teacher.trim(),
      courseCode: subjectForm.courseCode.trim() 
    });
    setSubjectForm({ name: '', color: SUBJECT_COLORS[0].value, teacher: '', courseCode: '' });
    setShowModal(false);
  };

  const handleDeleteSubject = async (id) => {
    await db.topics.where('subjectId').equals(id).delete();
    await db.subjects.delete(id);
    if (expanded === id) setExpanded(null);
  };

  const handleAddTopic = async (subjectId) => {
    if (!newTopic.trim()) return;
    const count = topics.filter(t => t.subjectId === subjectId).length;
    await db.topics.add({ subjectId, name: newTopic.trim(), completed: false, order: count });
    setNewTopic('');
  };

  const toggleTopic = async (topic) => {
    await db.topics.update(topic.id, { completed: !topic.completed });
  };

  const deleteTopic = async (id) => {
    await db.topics.delete(id);
  };

  const generateTopics = async (subject) => {
    if (!isGeminiReady()) return;
    setGenerating(subject.id);
    try {
      const response = await generateResponse(
        `List 12 common syllabus topics for the subject "${subject.name}" at the university/high school level. Return ONLY a numbered list, one topic per line, no explanations or extra text. Example format:\n1. Topic Name\n2. Topic Name`
      );
      const lines = response.split('\n').filter(l => l.trim());
      const existingCount = topics.filter(t => t.subjectId === subject.id).length;
      for (let i = 0; i < lines.length; i++) {
        const name = lines[i].replace(/^\d+[.)]\s*/, '').trim();
        if (name && name.length > 1) {
          await db.topics.add({ subjectId: subject.id, name, completed: false, order: existingCount + i });
        }
      }
    } catch (err) {
      console.error('Failed to generate topics:', err);
    }
    setGenerating(null);
  };

  const getSubjectTopics = (subjectId) => topics.filter(t => t.subjectId === subjectId).sort((a, b) => (a.order || 0) - (b.order || 0));

  return (
    <motion.div className="page" initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -20 }} transition={{ duration: 0.3 }}>
      <div className="page-header">
        <div className="flex-between">
          <div>
            <p className="section-subtitle">Manage Your Curriculum</p>
            <h1 className="gradient-text">Syllabus Tracker</h1>
          </div>
          <button className="btn btn-primary" onClick={() => setShowModal(true)}><Plus size={18} /> Add Subject</button>
        </div>
      </div>

      {subjects.length === 0 ? (
        <div className="empty-state">
          <div className="empty-icon">📚</div>
          <h3>No subjects yet</h3>
          <p>Start by adding your subjects, then fill in the syllabus topics for each one.</p>
          <button className="btn btn-primary" onClick={() => setShowModal(true)}><Plus size={18} /> Add Your First Subject</button>
        </div>
      ) : (
        <motion.div className="flex-col" style={{ gap: 'var(--space-md)' }} initial="hidden" animate="show" variants={{ hidden: {}, show: { transition: { staggerChildren: 0.08 } } }}>
          {subjects.map(subj => {
            const subjTopics = getSubjectTopics(subj.id);
            const prog = getSubjectProgress(subj.id);
            const isExpanded = expanded === subj.id;
            const completedCount = subjTopics.filter(t => t.completed).length;

            return (
              <motion.div key={subj.id} variants={{ hidden: { opacity: 0, y: 15 }, show: { opacity: 1, y: 0 } }}>
                <div
                  className="glass-card"
                  style={{ borderLeft: `4px solid ${subj.color}`, cursor: 'pointer', transition: 'all 0.2s' }}
                  onClick={() => setExpanded(isExpanded ? null : subj.id)}
                >
                  <div className="flex-between">
                    <div className="flex-row">
                      <div style={{ width: 36, height: 36, borderRadius: 'var(--radius-md)', background: `${subj.color}22`, display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                        <BookOpen size={18} style={{ color: subj.color }} />
                      </div>
                      <div>
                        <div style={{ fontWeight: 600, fontSize: '1.05rem', display: 'flex', alignItems: 'center', gap: '8px' }}>
                          {subj.name}
                          {subj.courseCode && <span className="badge badge-cyan" style={{ fontSize: '0.68rem', padding: '2px 8px' }}>{subj.courseCode}</span>}
                        </div>
                        <div className="text-xs" style={{ color: 'var(--text-tertiary)' }}>
                          {subj.teacher && `${subj.teacher} · `}{completedCount}/{subjTopics.length} topics
                        </div>
                      </div>
                    </div>
                    <div className="flex-row gap-sm">
                      <span className="badge" style={{ background: `${subj.color}22`, color: subj.color }}>{prog}%</span>
                      {isExpanded ? <ChevronDown size={18} style={{ color: 'var(--text-tertiary)' }} /> : <ChevronRight size={18} style={{ color: 'var(--text-tertiary)' }} />}
                    </div>
                  </div>

                  <div className="progress-bar mt-md" style={{ height: '5px' }}>
                    <motion.div className="progress-fill" style={{ background: `linear-gradient(90deg, ${subj.color}, ${subj.color}88)` }} initial={{ width: 0 }} animate={{ width: `${prog}%` }} transition={{ duration: 0.8 }} />
                  </div>
                </div>

                <AnimatePresence>
                  {isExpanded && (
                    <motion.div
                      initial={{ height: 0, opacity: 0 }}
                      animate={{ height: 'auto', opacity: 1 }}
                      exit={{ height: 0, opacity: 0 }}
                      transition={{ duration: 0.3 }}
                      style={{ overflow: 'hidden' }}
                    >
                      <div style={{ padding: '0 var(--space-md)', paddingTop: 'var(--space-sm)' }}>
                        {/* Syllabus & Timetable Doc Uploader */}
                        <div className="glass-card mb-md no-hover" style={{
                          padding: '16px',
                          background: 'rgba(255, 255, 255, 0.01)',
                          border: '1px dashed var(--glass-border)',
                          borderRadius: 'var(--radius-lg)'
                        }} onClick={e => e.stopPropagation()}>
                          <div className="flex-between mb-sm">
                            <div style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
                              <Sparkles size={14} style={{ color: 'var(--accent-cyan)' }} />
                              <span style={{ fontSize: '0.85rem', fontWeight: 600, color: 'var(--text-primary)' }}>AI Syllabus & Timetable Importer</span>
                            </div>
                            <div className="flex-row gap-xs" style={{ gap: '4px' }}>
                              <button
                                className="btn btn-ghost btn-sm"
                                style={{
                                  padding: '4px 8px',
                                  fontSize: '0.75rem',
                                  borderRadius: 'var(--radius-sm)',
                                  background: (activeTab[subj.id] || 'upload') === 'upload' ? 'var(--glass-bg-hover)' : 'transparent',
                                  color: (activeTab[subj.id] || 'upload') === 'upload' ? 'var(--accent-cyan)' : 'var(--text-tertiary)'
                                }}
                                onClick={() => setActiveTab(prev => ({ ...prev, [subj.id]: 'upload' }))}
                              >
                                File
                              </button>
                              <button
                                className="btn btn-ghost btn-sm"
                                style={{
                                  padding: '4px 8px',
                                  fontSize: '0.75rem',
                                  borderRadius: 'var(--radius-sm)',
                                  background: activeTab[subj.id] === 'paste' ? 'var(--glass-bg-hover)' : 'transparent',
                                  color: activeTab[subj.id] === 'paste' ? 'var(--accent-cyan)' : 'var(--text-tertiary)'
                                }}
                                onClick={() => setActiveTab(prev => ({ ...prev, [subj.id]: 'paste' }))}
                              >
                                Paste Text
                              </button>
                            </div>
                          </div>

                          {(activeTab[subj.id] || 'upload') === 'upload' ? (
                            <div style={{
                              border: '1px dashed rgba(255, 255, 255, 0.05)',
                              borderRadius: 'var(--radius-md)',
                              padding: '16px',
                              textAlign: 'center',
                              background: 'rgba(0, 0, 0, 0.1)',
                              cursor: 'pointer',
                              position: 'relative'
                            }}>
                              <input
                                type="file"
                                accept=".pdf,.txt,.md,.json"
                                onChange={(e) => handleFileUpload(subj, e)}
                                disabled={parsingDoc === subj.id}
                                style={{
                                  position: 'absolute',
                                  inset: 0,
                                  opacity: 0,
                                  cursor: 'pointer'
                                }}
                              />
                              <Upload size={24} style={{ color: 'var(--text-tertiary)', marginBottom: '8px' }} />
                              <div style={{ fontSize: '0.8rem', fontWeight: 500, color: 'var(--text-secondary)' }}>
                                Drag & drop or click to upload
                              </div>
                              <div style={{ fontSize: '0.7rem', color: 'var(--text-tertiary)', marginTop: '4px' }}>
                                Supports PDF, TXT, MD (Syllabus text & class times)
                              </div>
                            </div>
                          ) : (
                            <div className="flex-col gap-xs">
                              <textarea
                                className="form-textarea"
                                placeholder="Paste syllabus modules, course information, or schedule slots here..."
                                style={{ minHeight: '80px', fontSize: '0.82rem', padding: '10px' }}
                                value={pastedText[subj.id] || ''}
                                onChange={(e) => setPastedText(prev => ({ ...prev, [subj.id]: e.target.value }))}
                              />
                              <button
                                className="btn btn-primary btn-sm w-full"
                                style={{ marginTop: '4px' }}
                                onClick={() => handleDocParse(subj, pastedText[subj.id])}
                                disabled={parsingDoc === subj.id || !(pastedText[subj.id] || '').trim()}
                              >
                                <Sparkles size={12} /> Parse & Build Timetable
                              </button>
                            </div>
                          )}

                          {parsingDoc === subj.id && (
                            <div className="flex-row gap-sm" style={{ marginTop: '12px', justifyContent: 'center', fontSize: '0.8rem', color: 'var(--accent-cyan)' }}>
                              <Loader2 size={14} className="spinner" />
                              <span>AI is reading doc, figuring out timetable slots & extracting topics...</span>
                            </div>
                          )}

                          {parsedMessage && parsedMessage.subjectId === subj.id && (
                            <div style={{
                              marginTop: '12px',
                              padding: '8px 12px',
                              borderRadius: 'var(--radius-sm)',
                              background: 'rgba(52, 211, 153, 0.1)',
                              border: '1px solid rgba(52, 211, 153, 0.2)',
                              color: 'var(--accent-emerald)',
                              fontSize: '0.8rem',
                              textAlign: 'center'
                            }}>
                              {parsedMessage.text}
                            </div>
                          )}
                        </div>

                        {/* Topic List */}
                        {subjTopics.length === 0 ? (
                          <div style={{ padding: 'var(--space-lg)', textAlign: 'center', color: 'var(--text-tertiary)', fontSize: '0.85rem' }}>
                            No topics added yet. Add topics below or use AI to generate them.
                          </div>
                        ) : (
                          <div className="flex-col gap-sm" style={{ marginBottom: 'var(--space-md)' }}>
                            {subjTopics.map((topic, ti) => (
                              <motion.div
                                key={topic.id}
                                initial={{ opacity: 0, x: -10 }}
                                animate={{ opacity: 1, x: 0 }}
                                transition={{ delay: 0.03 * ti }}
                                className="flex-between"
                                style={{
                                  padding: '10px 14px',
                                  background: topic.completed ? 'rgba(52, 211, 153, 0.06)' : 'var(--glass-bg)',
                                  borderRadius: 'var(--radius-md)',
                                  border: `1px solid ${topic.completed ? 'rgba(52, 211, 153, 0.15)' : 'var(--glass-border)'}`,
                                }}
                              >
                                <label className="form-checkbox" onClick={e => e.stopPropagation()}>
                                  <input type="checkbox" checked={topic.completed} onChange={() => toggleTopic(topic)} />
                                  <span style={{
                                    fontSize: '0.88rem',
                                    textDecoration: topic.completed ? 'line-through' : 'none',
                                    color: topic.completed ? 'var(--text-tertiary)' : 'var(--text-primary)',
                                  }}>
                                    {topic.name}
                                  </span>
                                </label>
                                <button
                                  className="btn btn-ghost"
                                  style={{ padding: '4px', color: 'var(--text-tertiary)' }}
                                  onClick={(e) => { e.stopPropagation(); deleteTopic(topic.id); }}
                                >
                                  <Trash2 size={14} />
                                </button>
                              </motion.div>
                            ))}
                          </div>
                        )}

                        {/* Add Topic Input */}
                        <div className="flex-row" style={{ marginBottom: 'var(--space-md)' }}>
                          <input
                            className="form-input"
                            placeholder="Add a topic..."
                            value={newTopic}
                            onChange={e => setNewTopic(e.target.value)}
                            onKeyDown={e => e.key === 'Enter' && handleAddTopic(subj.id)}
                            onClick={e => e.stopPropagation()}
                            style={{ flex: 1 }}
                          />
                          <button className="btn btn-primary btn-sm" onClick={(e) => { e.stopPropagation(); handleAddTopic(subj.id); }}><Plus size={16} /></button>
                        </div>

                        {/* AI Recommendations Panel */}
                        <div className="glass-card mb-md no-hover" style={{
                          padding: '16px',
                          background: 'rgba(255, 255, 255, 0.01)',
                          border: '1px solid var(--glass-border)',
                          borderRadius: 'var(--radius-lg)'
                        }} onClick={e => e.stopPropagation()}>
                          <div className="flex-between mb-sm">
                            <div style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
                              <Sparkles size={14} style={{ color: 'var(--accent-cyan)' }} />
                              <span style={{ fontSize: '0.85rem', fontWeight: 600, color: 'var(--text-primary)' }}>AI Study Recommendations</span>
                            </div>
                            {isGeminiReady() && (
                              <button
                                className="btn btn-ghost btn-sm"
                                style={{ padding: '4px 8px', fontSize: '0.75rem', color: 'var(--accent-cyan)', display: 'flex', alignItems: 'center', gap: '4px', background: 'transparent', border: 'none', cursor: 'pointer' }}
                                onClick={() => handleFetchRecommendations(subj)}
                                disabled={fetchingRecs === subj.id}
                              >
                                {fetchingRecs === subj.id ? <Loader2 size={12} className="spinner" /> : (subj.recommendations ? 'Regenerate' : 'Get Recommendations')}
                              </button>
                            )}
                          </div>

                          {subj.recommendations ? (
                            <div
                              style={{ fontSize: '0.82rem', lineHeight: 1.6, color: 'var(--text-secondary)', maxHeight: '300px', overflowY: 'auto' }}
                              dangerouslySetInnerHTML={{ __html: renderMarkdown(subj.recommendations) }}
                            />
                          ) : fetchingRecs === subj.id ? (
                            <div className="flex-row gap-sm" style={{ padding: '12px 0', justifyContent: 'center', fontSize: '0.8rem', color: 'var(--accent-cyan)' }}>
                              <Loader2 size={14} className="spinner" />
                              <span>AI is searching for textbooks, courses, and playlists...</span>
                            </div>
                          ) : (
                            <div style={{ fontSize: '0.8rem', color: 'var(--text-tertiary)', textAlign: 'center', padding: '12px 0' }}>
                              Click 'Get Recommendations' to find matching textbooks, online courses, and YouTube playlists.
                            </div>
                          )}
                        </div>

                        {/* Action Buttons */}
                        <div className="flex-row" style={{ justifyContent: 'space-between', marginBottom: 'var(--space-md)' }}>
                          {isGeminiReady() && (
                            <button
                              className="btn btn-secondary btn-sm"
                              onClick={(e) => { e.stopPropagation(); generateTopics(subj); }}
                              disabled={generating === subj.id}
                            >
                              {generating === subj.id ? <><Loader2 size={14} className="spinner" /> Generating...</> : <><Sparkles size={14} /> AI Generate Topics</>}
                            </button>
                          )}
                          <button className="btn btn-danger btn-sm" onClick={(e) => { e.stopPropagation(); handleDeleteSubject(subj.id); }}>
                            <Trash2 size={14} /> Delete Subject
                          </button>
                        </div>
                      </div>
                    </motion.div>
                  )}
                </AnimatePresence>
              </motion.div>
            );
          })}
        </motion.div>
      )}

      {/* Add Subject Modal */}
      <AnimatePresence>
        {showModal && (
          <motion.div className="modal-overlay" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} onClick={() => setShowModal(false)}>
            <motion.div className="modal" initial={{ scale: 0.9, opacity: 0 }} animate={{ scale: 1, opacity: 1 }} exit={{ scale: 0.9, opacity: 0 }} onClick={e => e.stopPropagation()}>
              <div className="modal-header">
                <h3>Add Subject</h3>
                <button className="modal-close" onClick={() => setShowModal(false)}><X size={16} /></button>
              </div>

              <div className="form-group">
                <label className="form-label">Subject Name</label>
                <input className="form-input" placeholder="e.g. Mathematics, Physics..." value={subjectForm.name} onChange={e => setSubjectForm(f => ({ ...f, name: e.target.value }))} autoFocus />
              </div>

              <div className="form-group">
                <label className="form-label">Course Code (optional)</label>
                <input className="form-input" placeholder="e.g. MATH101, CS-203..." value={subjectForm.courseCode} onChange={e => setSubjectForm(f => ({ ...f, courseCode: e.target.value }))} />
              </div>

              <div className="form-group">
                <label className="form-label">Color</label>
                <div style={{ display: 'flex', gap: '8px', flexWrap: 'wrap' }}>
                  {SUBJECT_COLORS.map(c => (
                    <button
                      key={c.value}
                      onClick={() => setSubjectForm(f => ({ ...f, color: c.value }))}
                      style={{
                        width: 36, height: 36, borderRadius: 'var(--radius-md)', background: c.value, border: 'none', cursor: 'pointer',
                        outline: subjectForm.color === c.value ? `3px solid ${c.value}` : '3px solid transparent',
                        outlineOffset: '2px', transition: 'all 0.15s',
                        display: 'flex', alignItems: 'center', justifyContent: 'center',
                      }}
                    >
                      {subjectForm.color === c.value && <Check size={16} color="#fff" />}
                    </button>
                  ))}
                </div>
              </div>

              <div className="form-group">
                <label className="form-label">Teacher (optional)</label>
                <input className="form-input" placeholder="e.g. Dr. Smith" value={subjectForm.teacher} onChange={e => setSubjectForm(f => ({ ...f, teacher: e.target.value }))} />
              </div>

              <div className="modal-actions">
                <button className="btn btn-secondary" onClick={() => setShowModal(false)}>Cancel</button>
                <button className="btn btn-primary" onClick={handleAddSubject}>Add Subject</button>
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </motion.div>
  );
}
