import { useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { LogIn, UserPlus, Mail, Lock, User, GraduationCap, Sparkles, Loader2, RefreshCw } from 'lucide-react';
import { useApp } from '../context/AppContext';
import { useNavigate } from 'react-router-dom';
import db from '../db';

export default function Auth() {
  const { login } = useApp();
  const navigate = useNavigate();
  const [isLogin, setIsLogin] = useState(true);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  // Form states
  const [formData, setFormData] = useState({
    name: '',
    email: '',
    password: '',
    gender: 'Other',
    semester: '1',
  });

  const handleChange = (e) => {
    setFormData(prev => ({ ...prev, [e.target.name]: e.target.value }));
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setLoading(true);

    try {
      if (isLogin) {
        // Find user by email
        const user = await db.users.where('email').equalsIgnoreCase(formData.email).first();
        if (!user || user.password !== formData.password) {
          throw new Error('Invalid email or password.');
        }
        login(user);
        navigate('/');
      } else {
        // Registering
        if (!formData.name.trim() || !formData.email.trim() || !formData.password.trim()) {
          throw new Error('Please fill in all required fields.');
        }
        // Check if user exists
        const existing = await db.users.where('email').equalsIgnoreCase(formData.email).first();
        if (existing) {
          throw new Error('An account with this email already exists.');
        }

        // Add user
        const newUserId = await db.users.add({
          name: formData.name,
          email: formData.email,
          password: formData.password,
          gender: formData.gender,
          semester: Number(formData.semester),
        });

        const createdUser = await db.users.get(newUserId);
        login(createdUser);
        navigate('/');
      }
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div style={{
      display: 'flex',
      alignItems: 'center',
      justifyContent: 'center',
      minHeight: '100vh',
      padding: 'var(--space-md)',
      position: 'relative',
      overflow: 'hidden',
    }}>
      {/* Floating Orbs specifically for auth page background */}
      <div className="orb orb-1" style={{ top: '10%', left: '10%', width: '300px', height: '300px' }} />
      <div className="orb orb-2" style={{ bottom: '15%', right: '10%', width: '400px', height: '400px' }} />

      <motion.div
        className="glass-card"
        initial={{ opacity: 0, y: 30 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.5, type: 'spring' }}
        style={{
          width: '100%',
          maxWidth: '440px',
          padding: 'var(--space-xl)',
          position: 'relative',
          zIndex: 10,
          background: 'rgba(6, 8, 15, 0.75)',
        }}
      >
        <div style={{ textAlign: 'center', marginBottom: 'var(--space-xl)' }}>
          <span style={{
            fontSize: '2rem',
            fontWeight: 800,
            letterSpacing: '-0.5px',
            fontFamily: 'var(--font-heading)',
            background: 'var(--gradient-cyan-violet)',
            WebkitBackgroundClip: 'text',
            WebkitTextFillColor: 'transparent',
            display: 'inline-flex',
            alignItems: 'center',
            gap: '8px',
          }}>
            🎓 Syllabot
          </span>
          <p style={{ color: 'var(--text-tertiary)', marginTop: '8px', fontSize: '0.9rem' }}>
            {isLogin ? 'Welcome back! Sign in to track your studies.' : 'Get started by creating your account.'}
          </p>
        </div>

        {/* Tab Selector */}
        <div className="flex-row" style={{
          background: 'rgba(255,255,255,0.03)',
          borderRadius: 'var(--radius-md)',
          padding: '4px',
          marginBottom: 'var(--space-lg)',
          border: '1px solid var(--glass-border)',
        }}>
          <button
            type="button"
            className="w-full flex-row"
            style={{
              justifyContent: 'center',
              padding: '8px',
              borderRadius: 'var(--radius-sm)',
              background: isLogin ? 'var(--gradient-cyan-violet)' : 'transparent',
              color: isLogin ? 'var(--bg-main)' : 'var(--text-secondary)',
              border: 'none',
              fontWeight: 600,
              cursor: 'pointer',
              fontSize: '0.85rem',
              transition: 'all 0.2s',
            }}
            onClick={() => { setIsLogin(true); setError(''); }}
          >
            <LogIn size={14} style={{ marginRight: '6px' }} /> Login
          </button>
          <button
            type="button"
            className="w-full flex-row"
            style={{
              justifyContent: 'center',
              padding: '8px',
              borderRadius: 'var(--radius-sm)',
              background: !isLogin ? 'var(--gradient-cyan-violet)' : 'transparent',
              color: !isLogin ? 'var(--bg-main)' : 'var(--text-secondary)',
              border: 'none',
              fontWeight: 600,
              cursor: 'pointer',
              fontSize: '0.85rem',
              transition: 'all 0.2s',
            }}
            onClick={() => { setIsLogin(false); setError(''); }}
          >
            <UserPlus size={14} style={{ marginRight: '6px' }} /> Register
          </button>
        </div>

        <form onSubmit={handleSubmit} className="flex-col gap-md">
          {error && (
            <motion.div
              initial={{ opacity: 0, scale: 0.95 }}
              animate={{ opacity: 1, scale: 1 }}
              style={{
                padding: '10px 14px',
                background: 'rgba(248, 113, 113, 0.1)',
                border: '1px solid rgba(248, 113, 113, 0.3)',
                borderRadius: 'var(--radius-md)',
                color: 'var(--accent-red)',
                fontSize: '0.85rem',
              }}
            >
              ⚠️ {error}
            </motion.div>
          )}

          <AnimatePresence mode="popLayout">
            {!isLogin && (
              <motion.div
                initial={{ opacity: 0, height: 0 }}
                animate={{ opacity: 1, height: 'auto' }}
                exit={{ opacity: 0, height: 0 }}
                transition={{ duration: 0.2 }}
                className="flex-col gap-md"
                style={{ overflow: 'hidden' }}
              >
                <div className="form-group">
                  <label className="form-label">Full Name</label>
                  <div style={{ position: 'relative' }}>
                    <User size={16} style={{ position: 'absolute', left: '12px', top: '12px', color: 'var(--text-tertiary)' }} />
                    <input
                      name="name"
                      type="text"
                      className="form-input"
                      style={{ paddingLeft: '38px' }}
                      placeholder="e.g. John Doe"
                      value={formData.name}
                      onChange={handleChange}
                      required={!isLogin}
                    />
                  </div>
                </div>

                <div className="grid-2">
                  <div className="form-group">
                    <label className="form-label">Gender</label>
                    <select
                      name="gender"
                      className="form-select"
                      value={formData.gender}
                      onChange={handleChange}
                    >
                      <option value="Male">Male</option>
                      <option value="Female">Female</option>
                      <option value="Other">Other</option>
                    </select>
                  </div>

                  <div className="form-group">
                    <label className="form-label">Semester</label>
                    <select
                      name="semester"
                      className="form-select"
                      value={formData.semester}
                      onChange={handleChange}
                    >
                      {[1, 2, 3, 4, 5, 6, 7, 8, 9, 10].map(s => (
                        <option key={s} value={s}>Sem {s}</option>
                      ))}
                    </select>
                  </div>
                </div>
              </motion.div>
            )}
          </AnimatePresence>

          <div className="form-group">
            <label className="form-label">Email Address</label>
            <div style={{ position: 'relative' }}>
              <Mail size={16} style={{ position: 'absolute', left: '12px', top: '12px', color: 'var(--text-tertiary)' }} />
              <input
                name="email"
                type="email"
                className="form-input"
                style={{ paddingLeft: '38px' }}
                placeholder="your.email@domain.com"
                value={formData.email}
                onChange={handleChange}
                required
              />
            </div>
          </div>

          <div className="form-group">
            <label className="form-label">Password</label>
            <div style={{ position: 'relative' }}>
              <Lock size={16} style={{ position: 'absolute', left: '12px', top: '12px', color: 'var(--text-tertiary)' }} />
              <input
                name="password"
                type="password"
                className="form-input"
                style={{ paddingLeft: '38px' }}
                placeholder="••••••••"
                value={formData.password}
                onChange={handleChange}
                required
              />
            </div>
          </div>

          <button
            type="submit"
            className="btn btn-primary w-full mt-sm"
            disabled={loading}
            style={{
              padding: '12px',
              fontSize: '0.95rem',
              background: 'var(--gradient-cyan-violet)',
              color: 'var(--bg-main)',
              fontWeight: 700,
            }}
          >
            {loading ? (
              <><Loader2 size={16} style={{ animation: 'spin 0.6s linear infinite' }} /> Processing...</>
            ) : isLogin ? (
              <><LogIn size={16} /> Sign In</>
            ) : (
              <><Sparkles size={16} /> Register Account</>
            )}
          </button>
        </form>
      </motion.div>
    </div>
  );
}
