import { motion } from 'framer-motion';
import { useLiveQuery } from 'dexie-react-hooks';
import { Trophy, Check, Lock, ChevronRight, Award, Flame, BookOpen, Clock } from 'lucide-react';
import { useApp } from '../context/AppContext';
import db from '../db';
import { useNavigate } from 'react-router-dom';

const container = { hidden: {}, show: { transition: { staggerChildren: 0.05 } } };
const item = { hidden: { opacity: 0, y: 15 }, show: { opacity: 1, y: 0, transition: { duration: 0.35 } } };

export default function Achievements() {
  const navigate = useNavigate();
  const { currentStreak, getSubjectProgress } = useApp();

  // Load IndexedDB tables to evaluate milestones
  const subjects = useLiveQuery(() => db.subjects.toArray()) || [];
  const topics = useLiveQuery(() => db.topics.toArray()) || [];
  const timetable = useLiveQuery(() => db.timetable.toArray()) || [];
  const checkins = useLiveQuery(() => db.checkins.toArray()) || [];
  const assignments = useLiveQuery(() => db.assignments.toArray()) || [];
  const notes = useLiveQuery(() => db.notes.toArray()) || [];
  const chatMessagesCount = useLiveQuery(() => db.chatMessages.count()) || 0;

  const completedTopicsCount = topics.filter(t => t.completed).length;
  const completedAssignmentsCount = assignments.filter(a => a.status === 'completed').length;

  // Evaluate subject master (at least one subject has topics and is 100% completed)
  const isSubjectMaster = subjects.some(s => {
    const subjectTopics = topics.filter(t => t.subjectId === s.id);
    return subjectTopics.length > 0 && subjectTopics.every(t => t.completed);
  });

  // Definition of achievements
  const ACHIEVEMENTS_LIST = [
    {
      id: 'first-subject',
      title: 'Academic Beginner',
      desc: 'Add your first subject to Syllabot.',
      icon: '📚',
      isUnlocked: subjects.length >= 1,
      current: subjects.length,
      target: 1,
    },
    {
      id: 'curriculum-scholar',
      title: 'Curriculum Builder',
      desc: 'Add 5 or more subjects to your curriculum.',
      icon: '🎓',
      isUnlocked: subjects.length >= 5,
      current: subjects.length,
      target: 5,
    },
    {
      id: 'first-topic',
      title: 'First Milestone',
      desc: 'Mark your first syllabus topic as completed.',
      icon: '🎯',
      isUnlocked: completedTopicsCount >= 1,
      current: completedTopicsCount,
      target: 1,
    },
    {
      id: 'subject-master',
      title: 'Subject Master',
      desc: 'Complete 100% of the topics in any subject.',
      icon: '🏆',
      isUnlocked: isSubjectMaster,
      current: isSubjectMaster ? 1 : 0,
      target: 1,
    },
    {
      id: 'first-timetable',
      title: 'Organized Scholar',
      desc: 'Add your first class timetable slot.',
      icon: '📅',
      isUnlocked: timetable.length >= 1,
      current: timetable.length,
      target: 1,
    },
    {
      id: 'first-checkin',
      title: 'Class Attendee',
      desc: 'Log your first post-class check-in.',
      icon: '⚡',
      isUnlocked: checkins.length >= 1,
      current: checkins.length,
      target: 1,
    },
    {
      id: 'first-assignment',
      title: 'Task Crusher',
      desc: 'Complete your first homework assignment.',
      icon: '📋',
      isUnlocked: completedAssignmentsCount >= 1,
      current: completedAssignmentsCount,
      target: 1,
    },
    {
      id: 'homework-hero',
      title: 'Homework Hero',
      desc: 'Complete 5 homework assignments.',
      icon: '💪',
      isUnlocked: completedAssignmentsCount >= 5,
      current: completedAssignmentsCount,
      target: 5,
    },
    {
      id: 'streak-starter',
      title: 'Streak Starter',
      desc: 'Achieve a 3-day study streak.',
      icon: '🔥',
      isUnlocked: currentStreak >= 3,
      current: currentStreak,
      target: 3,
    },
    {
      id: 'consistent-scholar',
      title: 'Unstoppable',
      desc: 'Maintain a 7-day study streak.',
      icon: '👑',
      isUnlocked: currentStreak >= 7,
      current: currentStreak,
      target: 7,
    },
    {
      id: 'first-notes',
      title: 'Academic Author',
      desc: 'Generate study notes for any topic using Gemini.',
      icon: '📝',
      isUnlocked: notes.length >= 1,
      current: notes.length,
      target: 1,
    },
    {
      id: 'first-chat',
      title: 'AI Collaborator',
      desc: 'Ask your AI Tutor for help on studies.',
      icon: '💬',
      isUnlocked: chatMessagesCount >= 1,
      current: chatMessagesCount,
      target: 1,
    },
  ];

  const unlockedCount = ACHIEVEMENTS_LIST.filter(a => a.isUnlocked).length;
  const unlockPercentage = ACHIEVEMENTS_LIST.length > 0
    ? Math.round((unlockedCount / ACHIEVEMENTS_LIST.length) * 100)
    : 0;

  return (
    <motion.div
      className="page"
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      exit={{ opacity: 0, y: -20 }}
      transition={{ duration: 0.3 }}
    >
      <div className="page-header">
        <p className="section-subtitle">Gamification</p>
        <h1 className="gradient-text">Achievements</h1>
        <p>Unlock premium badges by staying consistent and master your university syllabus.</p>
      </div>

      {/* Progress Header Card */}
      <motion.div
        className="glass-card"
        initial={{ opacity: 0, y: 10 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ delay: 0.1 }}
        style={{
          background: 'linear-gradient(135deg, rgba(34,211,238,0.08), rgba(167,139,250,0.06))',
          borderColor: 'rgba(34, 211, 238, 0.2)',
          marginBottom: 'var(--space-2xl)',
          padding: '24px 32px',
        }}
      >
        <div className="grid-2" style={{ alignItems: 'center' }}>
          <div>
            <div style={{ display: 'flex', alignItems: 'center', gap: '12px', marginBottom: '8px' }}>
              <Trophy size={28} style={{ color: 'var(--accent-cyan)' }} />
              <h2 style={{ fontFamily: 'var(--font-heading)', fontSize: '1.6rem', margin: 0 }}>
                {unlockedCount === ACHIEVEMENTS_LIST.length ? 'Perfect Score!' : 'Milestones Progress'}
              </h2>
            </div>
            <p className="text-sm" style={{ color: 'var(--text-secondary)' }}>
              You have unlocked <strong>{unlockedCount}</strong> of <strong>{ACHIEVEMENTS_LIST.length}</strong> badges ({unlockPercentage}%). Keep studying to unlock them all!
            </p>
          </div>
          <div style={{ textAlign: 'right' }}>
            <div style={{ fontSize: '2.5rem', fontWeight: 800, fontFamily: 'var(--font-heading)', color: 'var(--accent-cyan)' }}>
              {unlockPercentage}%
            </div>
            <div className="progress-bar" style={{ height: '8px', width: '220px', marginLeft: 'auto', marginTop: '4px' }}>
              <motion.div
                className="progress-fill"
                initial={{ width: 0 }}
                animate={{ width: `${unlockPercentage}%` }}
                transition={{ duration: 1.2, ease: 'easeOut' }}
              />
            </div>
          </div>
        </div>
      </motion.div>

      {/* Badges Grid */}
      <motion.div
        className="achievements-grid"
        variants={container}
        initial="hidden"
        animate="show"
      >
        {ACHIEVEMENTS_LIST.map((ach) => {
          const progressVal = Math.min(ach.current, ach.target);
          const progressPercent = Math.round((progressVal / ach.target) * 100);

          return (
            <motion.div
              key={ach.id}
              className={`achievement-card ${ach.isUnlocked ? 'unlocked' : 'locked'}`}
              variants={item}
            >
              <div className="achievement-badge-icon">
                {ach.icon}
              </div>

              <div style={{ fontWeight: 600, fontSize: '1.05rem', color: ach.isUnlocked ? 'var(--text-primary)' : 'var(--text-secondary)', marginBottom: '4px' }}>
                {ach.title}
              </div>

              <p className="text-xs" style={{ color: 'var(--text-tertiary)', marginBottom: '14px', flexGrow: 1 }}>
                {ach.desc}
              </p>

              {/* Progress Tracker */}
              <div style={{ marginTop: 'auto' }}>
                <div className="flex-between" style={{ fontSize: '0.72rem', color: 'var(--text-tertiary)', marginBottom: '6px' }}>
                  <span>Progress</span>
                  <span>{progressVal}/{ach.target}</span>
                </div>
                <div className="achievement-progress-track">
                  <div
                    className="achievement-progress-fill"
                    style={{
                      width: `${progressPercent}%`,
                      background: ach.isUnlocked
                        ? 'var(--gradient-cyan-violet)'
                        : 'rgba(255, 255, 255, 0.1)',
                    }}
                  />
                </div>
              </div>

              {/* Lock Indicator */}
              <div className="achievement-lock-indicator">
                {ach.isUnlocked ? <Check size={12} /> : <Lock size={12} />}
              </div>
            </motion.div>
          );
        })}
      </motion.div>

      {/* Motivation Footer */}
      <div style={{ marginTop: 'var(--space-3xl)', textAlign: 'center' }}>
        <p className="text-sm" style={{ color: 'var(--text-tertiary)' }}>
          "Success is the sum of small efforts repeated daily."
        </p>
        <button className="btn btn-secondary btn-sm mt-md" onClick={() => navigate('/')}>
          Back to Dashboard
        </button>
      </div>
    </motion.div>
  );
}
