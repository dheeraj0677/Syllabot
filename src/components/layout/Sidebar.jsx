import { NavLink, useLocation } from 'react-router-dom';
import { 
  LayoutDashboard, Calendar, BookOpen, CheckCircle2, 
  Moon, ClipboardList, MessageCircle, Timer, StickyNote, 
  Settings, PanelLeftClose, PanelLeftOpen, Flame, LogOut, Trophy
} from 'lucide-react';
import { useApp } from '../../context/AppContext';

const navItems = [
  { path: '/', icon: LayoutDashboard, label: 'Dashboard' },
  { path: '/timetable', icon: Calendar, label: 'Timetable' },
  { path: '/syllabus', icon: BookOpen, label: 'Syllabus' },
  { path: '/checkin', icon: CheckCircle2, label: 'Check-in' },
  { path: '/study-plan', icon: Moon, label: 'Study Plan' },
  { path: '/assignments', icon: ClipboardList, label: 'Assignments' },
  { path: '/tutor', icon: MessageCircle, label: 'AI Tutor' },
  { path: '/exams', icon: Timer, label: 'Exams' },
  { path: '/notes', icon: StickyNote, label: 'Notes' },
  { path: '/achievements', icon: Trophy, label: 'Achievements' },
];

export default function Sidebar() {
  const { sidebarCollapsed, setSidebarCollapsed, overallProgress, currentStreak, currentUser, logout } = useApp();
  const location = useLocation();

  // Simple avatar initials or icon based on gender
  const getAvatarEmoji = () => {
    if (!currentUser) return '👤';
    if (currentUser.gender === 'Male') return '👨‍🎓';
    if (currentUser.gender === 'Female') return '👩‍🎓';
    return '🎓';
  };

  return (
    <aside className={`sidebar ${sidebarCollapsed ? 'collapsed' : ''}`}>
      <div className="sidebar-logo">
        <div className="logo-icon">🎓</div>
        <span className="logo-text">Syllabot</span>
      </div>

      <nav className="sidebar-nav">
        {navItems.map(({ path, icon: Icon, label }) => (
          <NavLink
            key={path}
            to={path}
            className={({ isActive }) => `nav-item ${isActive ? 'active' : ''}`}
          >
            <Icon />
            <span className="nav-label">{label}</span>
          </NavLink>
        ))}

        <div className="nav-divider" />

        <NavLink
          to="/settings"
          className={({ isActive }) => `nav-item ${isActive ? 'active' : ''}`}
        >
          <Settings />
          <span className="nav-label">Settings</span>
        </NavLink>
      </nav>

      {/* User profile info & logout */}
      {currentUser && (
        <div className="sidebar-user" style={{
          padding: '12px 14px',
          borderTop: '1px solid var(--glass-border)',
          background: 'rgba(255, 255, 255, 0.02)',
          display: 'flex',
          flexDirection: sidebarCollapsed ? 'column' : 'row',
          alignItems: 'center',
          justifyContent: sidebarCollapsed ? 'center' : 'space-between',
          gap: '8px',
        }}>
          <div className="flex-row" style={{ gap: '8px', width: sidebarCollapsed ? 'auto' : 'calc(100% - 32px)' }}>
            <div style={{
              width: 32,
              height: 32,
              borderRadius: '50%',
              background: 'var(--gradient-cyan-violet)',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              fontSize: '1rem',
              flexShrink: 0,
            }}>
              {getAvatarEmoji()}
            </div>
            {!sidebarCollapsed && (
              <div style={{ display: 'flex', flexDirection: 'column', minWidth: 0, width: '100%' }}>
                <span style={{ fontSize: '0.85rem', fontWeight: 600, color: 'var(--text-primary)', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>
                  {currentUser.name}
                </span>
                <span style={{ fontSize: '0.7rem', color: 'var(--text-tertiary)' }}>
                  Sem {currentUser.semester} · {currentUser.gender}
                </span>
              </div>
            )}
          </div>
          <button
            onClick={logout}
            className="btn btn-ghost btn-icon"
            title="Log Out"
            style={{
              padding: '6px',
              borderRadius: '50%',
              color: 'var(--text-tertiary)',
              background: 'rgba(255, 255, 255, 0.05)',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
            }}
          >
            <LogOut size={14} />
          </button>
        </div>
      )}

      <div className="sidebar-stats">
        <div className="stat-item">
          <span>Progress</span>
          <span className="stat-value">{overallProgress}%</span>
        </div>
        <div className="stat-item">
          <span>Streak</span>
          <span className="stat-value" style={{ display: 'flex', alignItems: 'center', gap: '4px' }}>
            <Flame size={14} /> {currentStreak}d
          </span>
        </div>
      </div>

      <button
        className="sidebar-toggle"
        onClick={() => setSidebarCollapsed(c => !c)}
        title={sidebarCollapsed ? 'Expand sidebar' : 'Collapse sidebar'}
      >
        {sidebarCollapsed ? <PanelLeftOpen size={18} /> : <PanelLeftClose size={18} />}
      </button>
    </aside>
  );
}
