import { useMemo } from 'react';
import { motion } from 'framer-motion';
import { useLiveQuery } from 'dexie-react-hooks';
import { BookOpen, Flame, Clock, Target, TrendingUp, ChevronRight, Calendar, ClipboardList, Sparkles, MessageCircle, Moon } from 'lucide-react';
import { useApp } from '../context/AppContext';
import db, { DAYS } from '../db';
import { useNavigate } from 'react-router-dom';

const QUOTES = [
  "The expert in anything was once a beginner.",
  "Small progress is still progress.",
  "Your future self will thank you for studying today.",
  "Consistency beats intensity. Keep going!",
  "Every topic mastered is a step closer to your goal.",
  "Dream big, study smart, stay focused.",
  "Education is the passport to the future.",
  "Success is the sum of small efforts repeated daily.",
];

function CircularProgress({ value, size = 100, strokeWidth = 8, color = 'url(#progressGrad)' }) {
  const radius = (size - strokeWidth) / 2;
  const circumference = radius * 2 * Math.PI;
  const offset = circumference - (value / 100) * circumference;

  return (
    <svg width={size} height={size} style={{ transform: 'rotate(-90deg)' }}>
      <defs>
        <linearGradient id="progressGrad" x1="0%" y1="0%" x2="100%" y2="100%">
          <stop offset="0%" stopColor="#22d3ee" />
          <stop offset="100%" stopColor="#a78bfa" />
        </linearGradient>
      </defs>
      <circle cx={size / 2} cy={size / 2} r={radius} fill="none" stroke="rgba(255,255,255,0.06)" strokeWidth={strokeWidth} />
      <motion.circle
        cx={size / 2} cy={size / 2} r={radius} fill="none"
        stroke={color} strokeWidth={strokeWidth} strokeLinecap="round"
        strokeDasharray={circumference}
        initial={{ strokeDashoffset: circumference }}
        animate={{ strokeDashoffset: offset }}
        transition={{ duration: 1.2, ease: 'easeOut' }}
      />
    </svg>
  );
}

const container = { hidden: {}, show: { transition: { staggerChildren: 0.07 } } };
const item = { hidden: { opacity: 0, y: 20 }, show: { opacity: 1, y: 0, transition: { duration: 0.4 } } };

export default function Dashboard() {
  const navigate = useNavigate();
  const { subjects, topics, assignments, exams, overallProgress, currentStreak, getSubjectProgress } = useApp();
  const timetable = useLiveQuery(() => db.timetable.toArray()) || [];

  const todayName = DAYS[new Date().getDay() === 0 ? 6 : new Date().getDay() - 1];
  const todayClasses = useMemo(() => {
    return timetable
      .filter(t => t.day === todayName)
      .sort((a, b) => a.startTime.localeCompare(b.startTime));
  }, [timetable, todayName]);

  const completedTopics = topics.filter(t => t.completed).length;
  const upcomingDeadlines = assignments
    .filter(a => a.status !== 'completed' && new Date(a.deadline) > new Date())
    .sort((a, b) => new Date(a.deadline) - new Date(b.deadline))
    .slice(0, 3);

  const upcomingExams = exams
    .filter(e => new Date(e.date) > new Date())
    .sort((a, b) => new Date(a.date) - new Date(b.date))
    .slice(0, 2);

  const greeting = () => {
    const h = new Date().getHours();
    if (h < 12) return 'Good Morning';
    if (h < 17) return 'Good Afternoon';
    return 'Good Evening';
  };

  const quote = QUOTES[Math.floor(new Date().getDate() % QUOTES.length)];

  const getSubjectById = (id) => subjects.find(s => s.id === id);

  const daysUntil = (date) => {
    const diff = Math.ceil((new Date(date) - new Date()) / (1000 * 60 * 60 * 24));
    return diff;
  };

  const now = new Date();
  const currentTime = `${String(now.getHours()).padStart(2, '0')}:${String(now.getMinutes()).padStart(2, '0')}`;

  return (
    <motion.div className="page" initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -20 }} transition={{ duration: 0.3 }}>
      {/* Welcome Header */}
      <div className="page-header">
        <p className="section-subtitle" style={{ color: 'var(--accent-cyan)' }}>
          {new Date().toLocaleDateString('en-US', { weekday: 'long', month: 'long', day: 'numeric' })}
        </p>
        <h1><span className="gradient-text">{greeting()}</span>, Student!</h1>
        <p style={{ fontStyle: 'italic', marginTop: '8px', fontSize: '0.95rem' }}>"{quote}"</p>
      </div>

      {/* Stats Grid */}
      <motion.div className="grid-4" variants={container} initial="hidden" animate="show" style={{ marginBottom: 'var(--space-2xl)' }}>
        <motion.div className="glass-card" variants={item} style={{ textAlign: 'center' }}>
          <div style={{ display: 'flex', justifyContent: 'center', marginBottom: '12px', position: 'relative' }}>
            <CircularProgress value={overallProgress} size={90} />
            <div style={{ position: 'absolute', top: '50%', left: '50%', transform: 'translate(-50%, -50%)' }}>
              <div style={{ fontSize: '1.5rem', fontWeight: 700, color: 'var(--accent-cyan)' }}>{overallProgress}%</div>
            </div>
          </div>
          <div className="text-sm" style={{ color: 'var(--text-secondary)' }}>Overall Progress</div>
        </motion.div>

        <motion.div className="glass-card" variants={item} style={{ textAlign: 'center' }}>
          <div className="streak-fire" style={{ justifyContent: 'center', fontSize: '2rem', marginBottom: '12px' }}>
            <span className="fire-emoji">🔥</span>
            <span style={{ fontFamily: 'var(--font-heading)', fontSize: '2.2rem' }}>{currentStreak}</span>
          </div>
          <div className="text-sm" style={{ color: 'var(--text-secondary)' }}>Day Streak</div>
        </motion.div>

        <motion.div className="glass-card" variants={item} style={{ textAlign: 'center' }}>
          <div style={{ marginBottom: '12px' }}>
            <Target size={28} style={{ color: 'var(--accent-emerald)', marginBottom: '4px' }} />
            <div style={{ fontSize: '2rem', fontWeight: 700, fontFamily: 'var(--font-heading)', color: 'var(--accent-emerald)' }}>
              {completedTopics}<span style={{ fontSize: '1rem', color: 'var(--text-tertiary)' }}>/{topics.length}</span>
            </div>
          </div>
          <div className="text-sm" style={{ color: 'var(--text-secondary)' }}>Topics Done</div>
        </motion.div>

        <motion.div className="glass-card" variants={item} style={{ textAlign: 'center' }}>
          <div style={{ marginBottom: '12px' }}>
            <ClipboardList size={28} style={{ color: 'var(--accent-amber)', marginBottom: '4px' }} />
            <div style={{ fontSize: '2rem', fontWeight: 700, fontFamily: 'var(--font-heading)', color: 'var(--accent-amber)' }}>
              {assignments.filter(a => a.status !== 'completed').length}
            </div>
          </div>
          <div className="text-sm" style={{ color: 'var(--text-secondary)' }}>Pending Tasks</div>
        </motion.div>
      </motion.div>

      <div className="grid-2" style={{ gap: 'var(--space-xl)' }}>
        {/* Today's Schedule */}
        <motion.div initial={{ opacity: 0, x: -20 }} animate={{ opacity: 1, x: 0 }} transition={{ delay: 0.3 }}>
          <div className="flex-between mb-md">
            <h3 className="section-title" style={{ marginBottom: 0 }}>Today's Schedule</h3>
            <button className="btn btn-ghost btn-sm" onClick={() => navigate('/timetable')}>
              View All <ChevronRight size={14} />
            </button>
          </div>
          {todayClasses.length === 0 ? (
            <div className="glass-card" style={{ textAlign: 'center', padding: 'var(--space-2xl)' }}>
              <Calendar size={32} style={{ opacity: 0.3, marginBottom: '12px' }} />
              <p style={{ color: 'var(--text-tertiary)' }}>No classes scheduled today</p>
            </div>
          ) : (
            <div className="flex-col gap-sm">
              {todayClasses.map((cls, i) => {
                const subj = getSubjectById(cls.subjectId);
                const isPast = currentTime > cls.endTime;
                const isCurrent = currentTime >= cls.startTime && currentTime <= cls.endTime;
                return (
                  <motion.div
                    key={cls.id}
                    className="glass-card"
                    initial={{ opacity: 0, x: -10 }}
                    animate={{ opacity: 1, x: 0 }}
                    transition={{ delay: 0.1 * i }}
                    style={{
                      padding: '14px 18px',
                      borderLeft: `3px solid ${subj?.color || 'var(--accent-cyan)'}`,
                      opacity: isPast ? 0.5 : 1,
                      position: 'relative',
                      overflow: 'hidden',
                    }}
                  >
                    {isCurrent && (
                      <div style={{
                        position: 'absolute', top: 0, right: 0, padding: '4px 10px',
                        background: 'var(--accent-emerald-dim)', color: 'var(--accent-emerald)',
                        fontSize: '0.7rem', fontWeight: 600, borderBottomLeftRadius: '8px',
                        textTransform: 'uppercase', letterSpacing: '0.05em',
                      }}>● Live</div>
                    )}
                    <div className="flex-between">
                      <div>
                        <div style={{ fontWeight: 600, color: subj?.color || 'var(--text-primary)' }}>{subj?.name || 'Unknown'}</div>
                        <div className="text-xs" style={{ color: 'var(--text-tertiary)', marginTop: '2px' }}>
                          <Clock size={12} style={{ display: 'inline', verticalAlign: 'middle', marginRight: '4px' }} />
                          {cls.startTime} – {cls.endTime}
                          {cls.room && <span> · {cls.room}</span>}
                        </div>
                      </div>
                    </div>
                  </motion.div>
                );
              })}
            </div>
          )}
        </motion.div>

        {/* Subject Progress */}
        <motion.div initial={{ opacity: 0, x: 20 }} animate={{ opacity: 1, x: 0 }} transition={{ delay: 0.4 }}>
          <div className="flex-between mb-md">
            <h3 className="section-title" style={{ marginBottom: 0 }}>Subject Progress</h3>
            <button className="btn btn-ghost btn-sm" onClick={() => navigate('/syllabus')}>
              View All <ChevronRight size={14} />
            </button>
          </div>
          {subjects.length === 0 ? (
            <div className="glass-card" style={{ textAlign: 'center', padding: 'var(--space-2xl)' }}>
              <BookOpen size={32} style={{ opacity: 0.3, marginBottom: '12px' }} />
              <p style={{ color: 'var(--text-tertiary)' }}>No subjects added yet</p>
              <button className="btn btn-primary btn-sm mt-md" onClick={() => navigate('/syllabus')}>Add Subjects</button>
            </div>
          ) : (
            <div className="flex-col gap-sm">
              {subjects.map((subj, i) => {
                const prog = getSubjectProgress(subj.id);
                return (
                  <motion.div
                    key={subj.id}
                    className="glass-card"
                    initial={{ opacity: 0, x: 10 }}
                    animate={{ opacity: 1, x: 0 }}
                    transition={{ delay: 0.08 * i }}
                    style={{ padding: '14px 18px', cursor: 'pointer' }}
                    onClick={() => navigate('/syllabus')}
                    whileHover={{ scale: 1.01 }}
                  >
                    <div className="flex-between" style={{ marginBottom: '8px' }}>
                      <div className="flex-row gap-sm">
                        <div style={{ width: 10, height: 10, borderRadius: '50%', background: subj.color }} />
                        <span style={{ fontWeight: 600, fontSize: '0.9rem' }}>{subj.name}</span>
                      </div>
                      <span className="text-sm" style={{ color: 'var(--accent-cyan)', fontWeight: 600 }}>{prog}%</span>
                    </div>
                    <div className="progress-bar" style={{ height: '6px' }}>
                      <motion.div
                        className="progress-fill"
                        initial={{ width: 0 }}
                        animate={{ width: `${prog}%` }}
                        transition={{ duration: 1, delay: 0.2 + 0.1 * i, ease: 'easeOut' }}
                        style={{ background: `linear-gradient(90deg, ${subj.color}, ${subj.color}88)` }}
                      />
                    </div>
                  </motion.div>
                );
              })}
            </div>
          )}
        </motion.div>
      </div>

      {/* Quick Actions */}
      <motion.div style={{ marginTop: 'var(--space-2xl)' }} initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.5 }}>
        <h3 className="section-title">Quick Actions</h3>
        <div className="grid-3">
          {[
            { icon: Sparkles, label: 'Post-Class Check-in', desc: 'Log what you covered today', path: '/checkin', color: 'var(--accent-emerald)', gradient: 'linear-gradient(135deg, rgba(52,211,153,0.15), rgba(34,211,238,0.08))' },
            { icon: Moon, label: "Tonight's Study Plan", desc: 'AI generates your plan', path: '/study-plan', color: 'var(--accent-violet)', gradient: 'linear-gradient(135deg, rgba(167,139,250,0.15), rgba(244,114,182,0.08))' },
            { icon: MessageCircle, label: 'Ask AI Tutor', desc: 'Get help on any topic', path: '/tutor', color: 'var(--accent-cyan)', gradient: 'linear-gradient(135deg, rgba(34,211,238,0.15), rgba(167,139,250,0.08))' },
          ].map((action, i) => (
            <motion.div
              key={action.path}
              className="glass-card"
              style={{ cursor: 'pointer', background: action.gradient, borderColor: `${action.color}33` }}
              onClick={() => navigate(action.path)}
              whileHover={{ scale: 1.03, y: -4 }}
              whileTap={{ scale: 0.98 }}
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: 0.6 + 0.1 * i }}
            >
              <action.icon size={28} style={{ color: action.color, marginBottom: '12px' }} />
              <div style={{ fontWeight: 600, fontSize: '1rem', marginBottom: '4px' }}>{action.label}</div>
              <p className="text-sm" style={{ color: 'var(--text-tertiary)' }}>{action.desc}</p>
            </motion.div>
          ))}
        </div>
      </motion.div>

      {/* Bottom Row: Deadlines + Exams */}
      <div className="grid-2" style={{ marginTop: 'var(--space-2xl)', gap: 'var(--space-xl)' }}>
        {/* Upcoming Deadlines */}
        <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.7 }}>
          <div className="flex-between mb-md">
            <h3 className="section-title" style={{ marginBottom: 0 }}>Upcoming Deadlines</h3>
            <button className="btn btn-ghost btn-sm" onClick={() => navigate('/assignments')}>
              View All <ChevronRight size={14} />
            </button>
          </div>
          {upcomingDeadlines.length === 0 ? (
            <div className="glass-card" style={{ textAlign: 'center', padding: 'var(--space-xl)' }}>
              <p style={{ color: 'var(--text-tertiary)' }}>No upcoming deadlines 🎉</p>
            </div>
          ) : (
            <div className="flex-col gap-sm">
              {upcomingDeadlines.map((a, i) => {
                const subj = getSubjectById(a.subjectId);
                const days = daysUntil(a.deadline);
                const urgency = days <= 1 ? 'var(--accent-red)' : days <= 3 ? 'var(--accent-amber)' : 'var(--accent-emerald)';
                return (
                  <div key={a.id} className="glass-card" style={{ padding: '14px 18px' }}>
                    <div className="flex-between">
                      <div>
                        <div style={{ fontWeight: 600, fontSize: '0.9rem' }}>{a.title}</div>
                        <div className="text-xs" style={{ color: 'var(--text-tertiary)', marginTop: '2px' }}>
                          {subj?.name} · Due {new Date(a.deadline).toLocaleDateString()}
                        </div>
                      </div>
                      <div className="badge" style={{ background: `${urgency}22`, color: urgency }}>
                        {days <= 0 ? 'Due today!' : `${days}d left`}
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </motion.div>

        {/* Upcoming Exams */}
        <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.8 }}>
          <div className="flex-between mb-md">
            <h3 className="section-title" style={{ marginBottom: 0 }}>Upcoming Exams</h3>
            <button className="btn btn-ghost btn-sm" onClick={() => navigate('/exams')}>
              View All <ChevronRight size={14} />
            </button>
          </div>
          {upcomingExams.length === 0 ? (
            <div className="glass-card" style={{ textAlign: 'center', padding: 'var(--space-xl)' }}>
              <p style={{ color: 'var(--text-tertiary)' }}>No upcoming exams</p>
            </div>
          ) : (
            <div className="flex-col gap-sm">
              {upcomingExams.map(ex => {
                const subj = getSubjectById(ex.subjectId);
                const days = daysUntil(ex.date);
                return (
                  <div key={ex.id} className="glass-card" style={{ padding: '14px 18px', borderLeft: `3px solid ${subj?.color || 'var(--accent-violet)'}` }}>
                    <div style={{ fontWeight: 600 }}>{ex.title}</div>
                    <div className="text-xs" style={{ color: 'var(--text-tertiary)', marginTop: '2px' }}>{subj?.name}</div>
                    <div className="countdown-digits" style={{ gap: '12px', margin: '10px 0 0', justifyContent: 'flex-start' }}>
                      <div className="countdown-unit">
                        <div className="countdown-number" style={{ fontSize: '1.4rem' }}>{days}</div>
                        <div className="countdown-label">days</div>
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </motion.div>
      </div>
    </motion.div>
  );
}
