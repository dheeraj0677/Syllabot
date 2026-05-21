import { createContext, useContext, useState, useEffect, useCallback } from 'react';
import { useLiveQuery } from 'dexie-react-hooks';
import db from '../db';
import { initializeGemini, isGeminiReady } from '../services/gemini';

const AppContext = createContext(null);

export function AppProvider({ children }) {
  const [sidebarCollapsed, setSidebarCollapsed] = useState(false);
  const [aiReady, setAiReady] = useState(false);
  const [currentUser, setCurrentUser] = useState(null);

  // Load user session on mount
  useEffect(() => {
    const savedUser = localStorage.getItem('syllabot_user');
    if (savedUser) {
      setCurrentUser(JSON.parse(savedUser));
    }
  }, []);

  const login = useCallback((user) => {
    localStorage.setItem('syllabot_user', JSON.stringify(user));
    setCurrentUser(user);
  }, []);

  const logout = useCallback(() => {
    localStorage.removeItem('syllabot_user');
    setCurrentUser(null);
  }, []);

  // Live queries for global data
  const subjects = useLiveQuery(() => db.subjects.toArray()) || [];
  const topics = useLiveQuery(() => db.topics.toArray()) || [];
  const exams = useLiveQuery(() => db.exams.toArray()) || [];
  const assignments = useLiveQuery(() => db.assignments.toArray()) || [];
  const streaks = useLiveQuery(() => db.streaks.toArray()) || [];

  // Initialize Gemini on mount
  useEffect(() => {
    let apiKey = localStorage.getItem('syllabot_gemini_key');
    if (!apiKey) {
      apiKey = 'AIzaSyCAoOnna-faAQi_b3dwPGR79iIu7-j1AuQ';
      localStorage.setItem('syllabot_gemini_key', apiKey);
    }
    const success = initializeGemini(apiKey);
    setAiReady(success);
  }, []);

  const setApiKey = useCallback((key) => {
    localStorage.setItem('syllabot_gemini_key', key);
    const success = initializeGemini(key);
    setAiReady(success);
    return success;
  }, []);

  // Calculate overall progress
  const overallProgress = topics.length > 0
    ? Math.round((topics.filter(t => t.completed).length / topics.length) * 100)
    : 0;

  // Calculate study streak
  const calculateStreak = useCallback(() => {
    if (streaks.length === 0) return 0;
    const sorted = [...streaks].sort((a, b) => new Date(b.date) - new Date(a.date));
    let streak = 0;
    const today = new Date();
    today.setHours(0, 0, 0, 0);

    for (let i = 0; i < sorted.length; i++) {
      const streakDate = new Date(sorted[i].date);
      streakDate.setHours(0, 0, 0, 0);
      const expectedDate = new Date(today);
      expectedDate.setDate(expectedDate.getDate() - i);

      if (streakDate.getTime() === expectedDate.getTime()) {
        streak++;
      } else {
        break;
      }
    }
    return streak;
  }, [streaks]);

  // Get subject progress
  const getSubjectProgress = useCallback((subjectId) => {
    const subjectTopics = topics.filter(t => t.subjectId === subjectId);
    if (subjectTopics.length === 0) return 0;
    return Math.round((subjectTopics.filter(t => t.completed).length / subjectTopics.length) * 100);
  }, [topics]);

  // Get subject by id
  const getSubject = useCallback((id) => {
    return subjects.find(s => s.id === id);
  }, [subjects]);

  // Record study activity for streak
  const recordStudy = useCallback(async (minutes = 30) => {
    const today = new Date().toISOString().split('T')[0];
    const existing = await db.streaks.where('date').equals(today).first();
    if (existing) {
      await db.streaks.update(existing.id, { minutesStudied: existing.minutesStudied + minutes });
    } else {
      await db.streaks.add({ date: today, minutesStudied: minutes });
    }
  }, []);

  const value = {
    currentUser,
    login,
    logout,
    subjects,
    topics,
    exams,
    assignments,
    streaks,
    aiReady,
    setApiKey,
    sidebarCollapsed,
    setSidebarCollapsed,
    overallProgress,
    currentStreak: calculateStreak(),
    getSubjectProgress,
    getSubject,
    recordStudy,
  };

  return <AppContext.Provider value={value}>{children}</AppContext.Provider>;
}

export function useApp() {
  const context = useContext(AppContext);
  if (!context) throw new Error('useApp must be used within AppProvider');
  return context;
}
