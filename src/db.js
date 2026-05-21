import Dexie from 'dexie';

export const db = new Dexie('SyllabotDB');

db.version(3).stores({
  users: '++id, email, password, name, gender, semester',
  subjects: '++id, name, color, teacher, courseCode',
  timetable: '++id, subjectId, day, startTime, endTime, room',
  topics: '++id, subjectId, name, completed, order',
  checkins: '++id, subjectId, date, topicsCovered, notes',
  studyPlans: '++id, date, content, completed, duration',
  assignments: '++id, subjectId, title, description, deadline, status, priority',
  chatMessages: '++id, sessionId, role, content, timestamp, topic',
  exams: '++id, subjectId, title, date, topics',
  notes: '++id, subjectId, topicId, title, content, createdAt',
  streaks: '++id, date, minutesStudied',
  settings: 'key'
});

// Default subject colors
export const SUBJECT_COLORS = [
  { name: 'Cyan', value: '#22d3ee', dim: 'rgba(34, 211, 238, 0.15)' },
  { name: 'Violet', value: '#a78bfa', dim: 'rgba(167, 139, 250, 0.15)' },
  { name: 'Pink', value: '#f472b6', dim: 'rgba(244, 114, 182, 0.15)' },
  { name: 'Amber', value: '#fbbf24', dim: 'rgba(251, 191, 36, 0.15)' },
  { name: 'Emerald', value: '#34d399', dim: 'rgba(52, 211, 153, 0.15)' },
  { name: 'Red', value: '#f87171', dim: 'rgba(248, 113, 113, 0.15)' },
  { name: 'Sky', value: '#38bdf8', dim: 'rgba(56, 189, 248, 0.15)' },
  { name: 'Orange', value: '#fb923c', dim: 'rgba(251, 146, 60, 0.15)' },
];

export const DAYS = ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday', 'Sunday'];
export const DAYS_SHORT = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'];

export default db;
