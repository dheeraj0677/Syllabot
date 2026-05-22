import { BrowserRouter, Routes, Route, useLocation, Navigate } from 'react-router-dom';
import { AnimatePresence } from 'framer-motion';
import { AppProvider, useApp } from './context/AppContext';
import Sidebar from './components/layout/Sidebar';
import Dashboard from './pages/Dashboard';
import Timetable from './pages/Timetable';
import Syllabus from './pages/Syllabus';
import CheckIn from './pages/CheckIn';
import StudyPlan from './pages/StudyPlan';
import Assignments from './pages/Assignments';
import AiTutor from './pages/AiTutor';
import ExamCountdown from './pages/ExamCountdown';
import Notes from './pages/Notes';
import SettingsPage from './pages/Settings';
import Auth from './pages/Auth';
import Achievements from './pages/Achievements';
import './index.css';

function FloatingOrbs() {
  return (
    <div className="floating-orbs">
      <div className="orb orb-1" />
      <div className="orb orb-2" />
      <div className="orb orb-3" />
    </div>
  );
}

function AnimatedRoutes() {
  const location = useLocation();
  const { sidebarCollapsed, currentUser } = useApp();

  const isAuthPage = location.pathname === '/auth';

  return (
    <div className={isAuthPage ? 'auth-content' : `main-content ${sidebarCollapsed ? 'collapsed' : ''}`}>
      <AnimatePresence mode="wait">
        <Routes location={location} key={location.pathname}>
          <Route path="/auth" element={!currentUser ? <Auth /> : <Navigate to="/" replace />} />
          <Route path="/" element={currentUser ? <Dashboard /> : <Navigate to="/auth" replace />} />
          <Route path="/timetable" element={currentUser ? <Timetable /> : <Navigate to="/auth" replace />} />
          <Route path="/syllabus" element={currentUser ? <Syllabus /> : <Navigate to="/auth" replace />} />
          <Route path="/checkin" element={currentUser ? <CheckIn /> : <Navigate to="/auth" replace />} />
          <Route path="/study-plan" element={currentUser ? <StudyPlan /> : <Navigate to="/auth" replace />} />
          <Route path="/assignments" element={currentUser ? <Assignments /> : <Navigate to="/auth" replace />} />
          <Route path="/tutor" element={currentUser ? <AiTutor /> : <Navigate to="/auth" replace />} />
          <Route path="/exams" element={currentUser ? <ExamCountdown /> : <Navigate to="/auth" replace />} />
          <Route path="/notes" element={currentUser ? <Notes /> : <Navigate to="/auth" replace />} />
          <Route path="/achievements" element={currentUser ? <Achievements /> : <Navigate to="/auth" replace />} />
          <Route path="/settings" element={currentUser ? <SettingsPage /> : <Navigate to="/auth" replace />} />
        </Routes>
      </AnimatePresence>
    </div>
  );
}

function AppContent() {
  const { currentUser } = useApp();
  const location = useLocation();
  const isAuthPage = location.pathname === '/auth';

  return (
    <div className="app-layout">
      {!isAuthPage && currentUser && <Sidebar />}
      <AnimatedRoutes />
    </div>
  );
}

export default function App() {
  return (
    <BrowserRouter>
      <AppProvider>
        <FloatingOrbs />
        <AppContent />
      </AppProvider>
    </BrowserRouter>
  );
}
