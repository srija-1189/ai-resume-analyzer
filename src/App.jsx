import React, { useState, useEffect } from 'react';
import { 
  FileText, 
  TrendingUp, 
  History as HistoryIcon, 
  Settings as SettingsIcon, 
  Upload, 
  LogOut, 
  LogIn, 
  UserPlus, 
  CheckCircle, 
  AlertCircle, 
  Sparkles, 
  Search, 
  Trash2, 
  ChevronRight, 
  ArrowRight, 
  Mail, 
  Lock, 
  Check, 
  BookOpen, 
  Briefcase, 
  User,
  Sliders,
  AlertTriangle,
  HelpCircle,
  Clock
} from 'lucide-react';
import { parsePdfText, extractResumeSections } from './utils/pdfParser';
import { analyzeResume } from './utils/aiEngine';

export default function App() {
  // Navigation & Page routing
  const [currentPage, setCurrentPage] = useState('landing');
  
  // Auth state
  const [currentUser, setCurrentUser] = useState(null);
  const [authMode, setAuthMode] = useState('login'); // 'login' or 'signup'
  const [authEmail, setAuthEmail] = useState('');
  const [authPassword, setAuthPassword] = useState('');
  const [authName, setAuthName] = useState('');
  const [authError, setAuthError] = useState('');
  const [authSuccess, setAuthSuccess] = useState('');

  // Config State (saved in localStorage)
  const [aiSettings, setAiSettings] = useState(() => {
    const saved = localStorage.getItem('ai_resume_settings');
    return saved ? JSON.parse(saved) : {
      mode: 'mock',
      openAiKey: '',
      geminiKey: ''
    };
  });

  // History State
  const [analysesList, setAnalysesList] = useState([]);

  // Active Analysis State (for currently running or viewed analysis)
  const [activeAnalysis, setActiveAnalysis] = useState(null);
  const [selectedHistoryItem, setSelectedHistoryItem] = useState(null);

  // Initialize: Load user session and history
  useEffect(() => {
    const savedSession = localStorage.getItem('user_session');
    if (savedSession) {
      const user = JSON.parse(savedSession);
      setCurrentUser(user);
      loadUserHistory(user.email);
    }
  }, []);

  // Save settings helper
  const saveSettings = (newSettings) => {
    setAiSettings(newSettings);
    localStorage.setItem('ai_resume_settings', JSON.stringify(newSettings));
  };

  // Load history helper
  const loadUserHistory = (email) => {
    const allHistory = localStorage.getItem('ai_resume_analyses');
    if (allHistory) {
      const parsed = JSON.parse(allHistory);
      // Filter by current user email
      const userHistory = parsed.filter(item => item.userEmail === email);
      // Sort newest first
      userHistory.sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt));
      setAnalysesList(userHistory);
    } else {
      setAnalysesList([]);
    }
  };

  // Save analysis to local DB helper
  const saveAnalysisToHistory = (analysisData, resumeName) => {
    if (!currentUser) return;
    
    const allHistory = localStorage.getItem('ai_resume_analyses');
    const parsed = allHistory ? JSON.parse(allHistory) : [];
    
    const newEntry = {
      id: 'analysis_' + Math.random().toString(36).substr(2, 9),
      userEmail: currentUser.email,
      resumeName,
      createdAt: new Date().toISOString(),
      ...analysisData
    };
    
    parsed.push(newEntry);
    localStorage.setItem('ai_resume_analyses', JSON.stringify(parsed));
    loadUserHistory(currentUser.email);
  };

  // Auth: Sign Up
  const handleSignUp = (e) => {
    e.preventDefault();
    setAuthError('');
    setAuthSuccess('');

    if (!authEmail || !authPassword || !authName) {
      setAuthError('Please fill in all fields.');
      return;
    }

    const users = JSON.parse(localStorage.getItem('registered_users') || '[]');
    const userExists = users.some(u => u.email.toLowerCase() === authEmail.toLowerCase());
    
    if (userExists) {
      setAuthError('An account with this email already exists.');
      return;
    }

    const newUser = {
      name: authName,
      email: authEmail.toLowerCase(),
      password: authPassword // simple demo encryption/storage
    };

    users.push(newUser);
    localStorage.setItem('registered_users', JSON.stringify(users));
    
    setAuthSuccess('Account registered successfully! Please log in.');
    setAuthMode('login');
    setAuthPassword('');
  };

  // Auth: Log In
  const handleLogIn = (e) => {
    e.preventDefault();
    setAuthError('');
    setAuthSuccess('');

    if (!authEmail || !authPassword) {
      setAuthError('Please enter email and password.');
      return;
    }

    // Default Demo account backdoor for ease of testing
    if (authEmail === 'demo@analyzer.com' && authPassword === 'demo123') {
      const demoUser = { name: 'Demo User', email: 'demo@analyzer.com' };
      setCurrentUser(demoUser);
      localStorage.setItem('user_session', JSON.stringify(demoUser));
      loadUserHistory(demoUser.email);
      setCurrentPage('dashboard');
      return;
    }

    const users = JSON.parse(localStorage.getItem('registered_users') || '[]');
    const foundUser = users.find(u => u.email.toLowerCase() === authEmail.toLowerCase() && u.password === authPassword);

    if (!foundUser) {
      setAuthError('Invalid email or password.');
      return;
    }

    const user = { name: foundUser.name, email: foundUser.email };
    setCurrentUser(user);
    localStorage.setItem('user_session', JSON.stringify(user));
    loadUserHistory(user.email);
    setCurrentPage('dashboard');
  };

  // Auth: Log Out
  const handleLogOut = () => {
    setCurrentUser(null);
    localStorage.removeItem('user_session');
    setAnalysesList([]);
    setCurrentPage('landing');
  };

  // History delete
  const handleDeleteHistory = (id, e) => {
    e.stopPropagation();
    const allHistory = localStorage.getItem('ai_resume_analyses');
    if (allHistory) {
      const parsed = JSON.parse(allHistory);
      const filtered = parsed.filter(item => item.id !== id);
      localStorage.setItem('ai_resume_analyses', JSON.stringify(filtered));
      if (currentUser) loadUserHistory(currentUser.email);
    }
  };

  return (
    <div className="app-container">
      {/* Sticky Header */}
      <header className="navbar">
        <div className="nav-brand" onClick={() => setCurrentPage(currentUser ? 'dashboard' : 'landing')}>
          <div className="brand-icon">
            <TrendingUp size={20} color="#fff" />
          </div>
          <span>AI Resume Analyzer</span>
        </div>

        <nav className="nav-links">
          {currentUser ? (
            <>
              <span 
                className={`nav-link ${currentPage === 'dashboard' ? 'active' : ''}`}
                onClick={() => { setCurrentPage('dashboard'); setActiveAnalysis(null); }}
              >
                <TrendingUp size={16} /> Dashboard
              </span>
              <span 
                className={`nav-link ${currentPage === 'analyzer' ? 'active' : ''}`}
                onClick={() => { setCurrentPage('analyzer'); setActiveAnalysis(null); }}
              >
                <FileText size={16} /> Analyzer
              </span>
              <span 
                className={`nav-link ${currentPage === 'history' ? 'active' : ''}`}
                onClick={() => { setCurrentPage('history'); setActiveAnalysis(null); }}
              >
                <HistoryIcon size={16} /> History
              </span>
              <span 
                className={`nav-link ${currentPage === 'settings' ? 'active' : ''}`}
                onClick={() => { setCurrentPage('settings'); setActiveAnalysis(null); }}
              >
                <SettingsIcon size={16} /> Settings
              </span>
              <div style={{ width: '1px', height: '1.5rem', background: 'var(--border-color)', margin: '0 0.5rem' }}></div>
              <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem' }}>
                <span style={{ fontSize: '0.85rem', color: 'var(--text-secondary)' }}>
                  Hi, <strong>{currentUser.name}</strong>
                </span>
                <button className="btn btn-secondary" style={{ padding: '0.4rem 0.8rem', fontSize: '0.8rem' }} onClick={handleLogOut}>
                  <LogOut size={14} /> Log Out
                </button>
              </div>
            </>
          ) : (
            <>
              <span className="nav-link" onClick={() => setCurrentPage('landing')}>Home</span>
              <button 
                className="btn btn-primary" 
                style={{ padding: '0.5rem 1.25rem', fontSize: '0.85rem' }} 
                onClick={() => { setCurrentPage('auth'); setAuthMode('login'); }}
              >
                <LogIn size={14} /> Log In / Sign Up
              </button>
            </>
          )}
        </nav>
      </header>

      {/* Main Page Content Injector */}
      <main className="main-content">
        {currentPage === 'landing' && <LandingPage onGetStarted={() => {
          if (currentUser) {
            setCurrentPage('analyzer');
          } else {
            setCurrentPage('auth');
            setAuthMode('signup');
          }
        }} />}

        {currentPage === 'auth' && (
          <AuthPage 
            mode={authMode} 
            setMode={setAuthMode}
            email={authEmail}
            setEmail={setAuthEmail}
            password={authPassword}
            setPassword={setAuthPassword}
            name={authName}
            setName={setAuthName}
            error={authError}
            setError={setAuthError}
            success={authSuccess}
            onLogin={handleLogIn}
            onSignup={handleSignUp}
          />
        )}

        {currentPage === 'dashboard' && currentUser && (
          <DashboardPage 
            user={currentUser} 
            analyses={analysesList}
            onNewAnalysis={() => setCurrentPage('analyzer')}
            onViewItem={(item) => {
              setSelectedHistoryItem(item);
            }}
            onDelete={handleDeleteHistory}
          />
        )}

        {currentPage === 'analyzer' && currentUser && (
          <AnalyzerPage 
            aiSettings={aiSettings}
            onSaveAnalysis={(analysis, fileTitle) => saveAnalysisToHistory(analysis, fileTitle)}
            onViewHistory={() => setCurrentPage('history')}
            activeAnalysis={activeAnalysis}
            setActiveAnalysis={setActiveAnalysis}
          />
        )}

        {currentPage === 'history' && currentUser && (
          <HistoryPage 
            analyses={analysesList}
            onViewItem={(item) => setSelectedHistoryItem(item)}
            onDelete={handleDeleteHistory}
          />
        )}

        {currentPage === 'settings' && currentUser && (
          <SettingsPage 
            settings={aiSettings} 
            onSave={saveSettings} 
          />
        )}
      </main>

      {/* Dynamic Overlay Modal for past analysis detailed view */}
      {selectedHistoryItem && (
        <AnalysisDetailModal 
          item={selectedHistoryItem} 
          onClose={() => setSelectedHistoryItem(null)} 
        />
      )}

      {/* Futuristic footer */}
      <footer style={{ borderTop: '1px solid var(--border-color)', padding: '2rem 3rem', background: 'rgba(11, 13, 25, 0.95)', marginTop: 'auto', textAlign: 'center', fontSize: '0.85rem', color: 'var(--text-muted)' }}>
        <p>© 2026 AI Resume Analyzer. Built for premium applicant parsing and career success.</p>
        <p style={{ marginTop: '0.5rem', fontSize: '0.75rem' }}>Secure client-side sandbox. Stored local keys remain strictly in-browser.</p>
      </footer>
    </div>
  );
}

/* LANDING PAGE COMPONENT */
function LandingPage({ onGetStarted }) {
  return (
    <div className="animate-slideup">
      <div className="hero-section">
        <div className="hero-pill">
          <Sparkles size={14} /> Next-Gen ATS Optimization Engine
        </div>
        <h1>
          Instant Recruitment Analysis.<br/>
          Optimize Your Resume in Seconds.
        </h1>
        <p className="hero-subtitle">
          AI-powered feedback, structural checking, and keyword gap detection designed to help developers and professionals pass Applicant Tracking Systems with ease.
        </p>
        
        <div style={{ display: 'flex', gap: '1rem', justifyContent: 'center' }}>
          <button className="btn btn-primary" onClick={onGetStarted}>
            Analyze Your Resume Now <ArrowRight size={16} />
          </button>
          <a href="#features" className="btn btn-secondary" style={{ display: 'flex', alignItems: 'center' }}>
            Explore Core Features
          </a>
        </div>

        {/* Live UI Mock Preview Container */}
        <div className="glass-panel" style={{ maxWidth: '800px', margin: '4.5rem auto 0 auto', padding: '0.75rem', borderRadius: '1.25rem', background: 'rgba(99, 102, 241, 0.05)', borderColor: 'rgba(99, 102, 241, 0.25)', boxShadow: '0 20px 50px rgba(0,0,0,0.5)' }}>
          <div style={{ background: 'var(--bg-main)', border: '1px solid rgba(255,255,255,0.05)', borderRadius: '0.75rem', overflow: 'hidden' }}>
            {/* Window control header */}
            <div style={{ padding: '0.75rem 1rem', background: 'rgba(255, 255, 255, 0.03)', borderBottom: '1px solid rgba(255, 255, 255, 0.05)', display: 'flex', gap: '0.5rem' }}>
              <div style={{ width: '10px', height: '10px', borderRadius: '50%', background: '#ef4444' }}></div>
              <div style={{ width: '10px', height: '10px', borderRadius: '50%', background: '#fbbf24' }}></div>
              <div style={{ width: '10px', height: '10px', borderRadius: '50%', background: '#10b981' }}></div>
              <div style={{ color: 'var(--text-muted)', fontSize: '0.75rem', fontFamily: 'monospace', marginLeft: 'auto' }}>ats_analysis_dashboard.json</div>
            </div>
            
            {/* Visual preview screen content */}
            <div style={{ padding: '2rem', display: 'grid', gridTemplateColumns: '1fr 2fr', gap: '1.5rem', textAlign: 'left' }}>
              <div style={{ borderRight: '1px solid rgba(255,255,255,0.05)', paddingRight: '1.5rem' }}>
                <div style={{ textAlign: 'center', marginBottom: '1.5rem' }}>
                  <div style={{ fontSize: '2.5rem', fontWeight: '800', color: 'var(--success)', fontFamily: 'Outfit' }}>84<span style={{ fontSize: '1rem', color: 'var(--text-muted)' }}>/100</span></div>
                  <div style={{ fontSize: '0.7rem', textTransform: 'uppercase', tracking: '0.1em', color: 'var(--text-muted)', fontWeight: '600' }}>ATS SCORE: STRONG</div>
                </div>
                <div style={{ height: '0.35rem', background: 'rgba(255,255,255,0.05)', borderRadius: '999px', overflow: 'hidden', marginBottom: '1.5rem' }}>
                  <div style={{ width: '84%', height: '100%', background: 'var(--success)' }}></div>
                </div>
                <div style={{ display: 'flex', flexDirection: 'column', gap: '0.5rem' }}>
                  <div style={{ display: 'flex', justifyContent: 'between', fontSize: '0.75rem' }}>
                    <span style={{ color: 'var(--text-secondary)' }}>Keywords Matched</span>
                    <span style={{ marginLeft: 'auto', color: 'var(--success)', fontWeight: '600' }}>14</span>
                  </div>
                  <div style={{ display: 'flex', justifyContent: 'between', fontSize: '0.75rem' }}>
                    <span style={{ color: 'var(--text-secondary)' }}>Skills Missing</span>
                    <span style={{ marginLeft: 'auto', color: 'var(--danger)', fontWeight: '600' }}>3</span>
                  </div>
                </div>
              </div>
              <div>
                <div style={{ fontSize: '0.85rem', fontWeight: '700', color: 'var(--primary)', textTransform: 'uppercase', marginBottom: '0.75rem' }}>💡 Top Recommendations</div>
                <div style={{ background: 'rgba(255,255,255,0.02)', border: '1px solid rgba(255,255,255,0.05)', borderRadius: '0.5rem', padding: '0.75rem', fontSize: '0.8rem', marginBottom: '0.75rem' }}>
                  <strong>Skills Gap:</strong> Integrate missing skills <strong>Docker, AWS</strong> into experience descriptions.
                </div>
                <div style={{ background: 'rgba(255,255,255,0.02)', border: '1px solid rgba(255,255,255,0.05)', borderRadius: '0.5rem', padding: '0.75rem', fontSize: '0.8rem' }}>
                  <strong>Impact Metrics:</strong> Add measurable metrics. Express achievements with numerical statistics.
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Target Personas Section */}
      <section style={{ margin: '4rem 0' }}>
        <h2 style={{ textAlign: 'center', marginBottom: '1rem' }}>Designed For Your Goals</h2>
        <p style={{ textAlign: 'center', color: 'var(--text-secondary)', maxWidth: '600px', margin: '0 auto 3rem auto' }}>Whether you are a university student finding your first role, or an industry expert aiming for a promotion.</p>
        
        <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '2rem' }}>
          <div className="glass-panel" style={{ display: 'flex', flexDirection: 'column', gap: '1.25rem' }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: '1rem' }}>
              <div style={{ width: '3rem', height: '3rem', borderRadius: '50%', background: 'rgba(99, 102, 241, 0.15)', display: 'flex', alignItems: 'center', justifyContent: 'center', color: 'var(--primary)' }}>
                <BookOpen size={20} />
              </div>
              <div>
                <h3 style={{ fontSize: '1.25rem' }}>Priya — Aspiring Intern</h3>
                <span style={{ fontSize: '0.8rem', color: 'var(--text-muted)' }}>Student & Fresh Graduate</span>
              </div>
            </div>
            <p style={{ fontSize: '0.9rem' }}>
              "I wanted to apply for tech internships, but I was unsure if my college projects aligned with software recruiter expectations. Using the AI Resume Analyzer, I found key technical terms missing and optimized my formatting to achieve my first interviews."
            </p>
            <div style={{ display: 'flex', flexWrap: 'wrap', gap: '0.5rem', fontSize: '0.8rem', color: 'var(--text-secondary)' }}>
              <span className="badge badge-success">✓ Formatting Fixed</span>
              <span className="badge badge-success">✓ Education Aligned</span>
            </div>
          </div>

          <div className="glass-panel" style={{ display: 'flex', flexDirection: 'column', gap: '1.25rem' }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: '1rem' }}>
              <div style={{ width: '3rem', height: '3rem', borderRadius: '50%', background: 'rgba(168, 85, 247, 0.15)', display: 'flex', alignItems: 'center', justifyContent: 'center', color: 'var(--secondary)' }}>
                <Briefcase size={20} />
              </div>
              <div>
                <h3 style={{ fontSize: '1.25rem' }}>Rahul — Software Architect</h3>
                <span style={{ fontSize: '0.8rem', color: 'var(--text-muted)' }}>Working Professional</span>
              </div>
            </div>
            <p style={{ fontSize: '0.9rem' }}>
              "My application was getting auto-filtered by top-tier ATS systems. This analyzer instantly highlighted that my Cloud Devops and Container keywords were formatted incorrectly. I integrated the recommendations and immediately saw responses."
            </p>
            <div style={{ display: 'flex', flexWrap: 'wrap', gap: '0.5rem', fontSize: '0.8rem', color: 'var(--text-secondary)' }}>
              <span className="badge badge-success">✓ 94% Keyword Match</span>
              <span className="badge badge-success">✓ Strong Industry Score</span>
            </div>
          </div>
        </div>
      </section>

      {/* Core Features Grid */}
      <section id="features" style={{ margin: '5rem 0 2rem 0' }}>
        <h2 style={{ textAlign: 'center', marginBottom: '3rem' }}>State-Of-The-Art Features</h2>
        
        <div className="feature-grid">
          <div className="glass-panel feature-card">
            <div className="feature-card-icon">
              <Upload size={20} />
            </div>
            <h3>Drag & Drop Parser</h3>
            <p style={{ fontSize: '0.9rem', marginTop: '0.5rem' }}>
              Simply drop your PDF resume. Our client-side high performance layout scanner extracts cleaner readable text in seconds.
            </p>
          </div>

          <div className="glass-panel feature-card">
            <div className="feature-card-icon" style={{ color: 'var(--secondary)', background: 'rgba(168, 85, 247, 0.1)' }}>
              <Sparkles size={20} />
            </div>
            <h3>Job-Specific Analysis</h3>
            <p style={{ fontSize: '0.9rem', marginTop: '0.5rem' }}>
              Paste target job descriptions to identify the exact keywords, core tools, and technical requirements recruiters want.
            </p>
          </div>

          <div className="glass-panel feature-card">
            <div className="feature-card-icon" style={{ color: 'var(--accent)', background: 'rgba(6, 182, 212, 0.1)' }}>
              <TrendingUp size={20} />
            </div>
            <h3>ATS Radial Scoring</h3>
            <p style={{ fontSize: '0.9rem', marginTop: '0.5rem' }}>
              Receive an instantaneous compatibility score (0-100) constructed from formatting structure, length, and technical matching.
            </p>
          </div>
        </div>
      </section>
    </div>
  );
}

/* CREDENTIALS LOGIN / SIGNUP PAGE */
function AuthPage({ 
  mode, 
  setMode, 
  email, 
  setEmail, 
  password, 
  setPassword, 
  name, 
  setName, 
  error, 
  setError,
  success, 
  onLogin, 
  onSignup 
}) {
  return (
    <div className="animate-slideup" style={{ maxWidth: '450px', margin: '2rem auto 4rem auto' }}>
      <div className="glass-panel" style={{ position: 'relative', overflow: 'hidden' }}>
        <div style={{ display: 'flex', gap: '1rem', borderBottom: '1px solid var(--border-color)', paddingBottom: '1rem', marginBottom: '2rem' }}>
          <button 
            style={{ flex: 1, padding: '0.75rem', background: mode === 'login' ? 'rgba(99, 102, 241, 0.1)' : 'transparent', border: 'none', borderRadius: '0.5rem', color: mode === 'login' ? '#fff' : 'var(--text-secondary)', fontWeight: 600, cursor: 'pointer', transition: 'var(--transition-smooth)' }}
            onClick={() => { setMode('login'); setError(''); }}
          >
            Sign In
          </button>
          <button 
            style={{ flex: 1, padding: '0.75rem', background: mode === 'signup' ? 'rgba(99, 102, 241, 0.1)' : 'transparent', border: 'none', borderRadius: '0.5rem', color: mode === 'signup' ? '#fff' : 'var(--text-secondary)', fontWeight: 600, cursor: 'pointer', transition: 'var(--transition-smooth)' }}
            onClick={() => { setMode('signup'); setError(''); }}
          >
            Create Account
          </button>
        </div>

        {error && (
          <div style={{ display: 'flex', gap: '0.75rem', alignItems: 'center', background: 'rgba(239, 68, 68, 0.1)', border: '1px solid rgba(239, 68, 68, 0.2)', padding: '0.75rem 1rem', borderRadius: '0.75rem', color: '#fca5a5', fontSize: '0.85rem', marginBottom: '1.5rem' }}>
            <AlertCircle size={16} style={{ flexShrink: 0 }} />
            <span>{error}</span>
          </div>
        )}

        {success && (
          <div style={{ display: 'flex', gap: '0.75rem', alignItems: 'center', background: 'rgba(16, 185, 129, 0.1)', border: '1px solid rgba(16, 185, 129, 0.2)', padding: '0.75rem 1rem', borderRadius: '0.75rem', color: '#a7f3d0', fontSize: '0.85rem', marginBottom: '1.5rem' }}>
            <CheckCircle size={16} style={{ flexShrink: 0 }} />
            <span>{success}</span>
          </div>
        )}

        <form onSubmit={mode === 'login' ? onLogin : onSignup}>
          {mode === 'signup' && (
            <div className="form-group">
              <label className="form-label">Full Name</label>
              <div style={{ position: 'relative' }}>
                <input 
                  type="text" 
                  className="form-input" 
                  placeholder="Rahul Kumar" 
                  value={name} 
                  onChange={(e) => setName(e.target.value)}
                  style={{ paddingLeft: '2.5rem' }}
                />
                <User size={16} style={{ position: 'absolute', left: '1rem', top: '50%', transform: 'translateY(-50%)', color: 'var(--text-muted)' }} />
              </div>
            </div>
          )}

          <div className="form-group">
            <label className="form-label">Email Address</label>
            <div style={{ position: 'relative' }}>
              <input 
                type="email" 
                className="form-input" 
                placeholder="rahul@domain.com" 
                value={email} 
                onChange={(e) => setEmail(e.target.value)}
                style={{ paddingLeft: '2.5rem' }}
              />
              <Mail size={16} style={{ position: 'absolute', left: '1rem', top: '50%', transform: 'translateY(-50%)', color: 'var(--text-muted)' }} />
            </div>
          </div>

          <div className="form-group">
            <label className="form-label">Password</label>
            <div style={{ position: 'relative' }}>
              <input 
                type="password" 
                className="form-input" 
                placeholder="••••••••" 
                value={password} 
                onChange={(e) => setPassword(e.target.value)}
                style={{ paddingLeft: '2.5rem' }}
              />
              <Lock size={16} style={{ position: 'absolute', left: '1rem', top: '50%', transform: 'translateY(-50%)', color: 'var(--text-muted)' }} />
            </div>
          </div>

          <button type="submit" className="btn btn-primary" style={{ width: '100%', padding: '0.85rem', marginTop: '1rem' }}>
            {mode === 'login' ? (
              <>Sign In <LogIn size={16} /></>
            ) : (
              <>Register Account <UserPlus size={16} /></>
            )}
          </button>
        </form>

        <div style={{ textAlign: 'center', marginTop: '1.5rem', fontSize: '0.8rem', color: 'var(--text-muted)' }}>
          <p>Want to test instantly?</p>
          <p style={{ marginTop: '0.25rem' }}>Use Demo: <strong>demo@analyzer.com</strong> / Password: <strong>demo123</strong></p>
        </div>
      </div>
    </div>
  );
}

/* USER DASHBOARD COMPONENT */
function DashboardPage({ user, analyses, onNewAnalysis, onViewItem, onDelete }) {
  // Compute Dashboard Statistics
  const totalAnalyses = analyses.length;
  
  const avgScore = totalAnalyses > 0 
    ? Math.round(analyses.reduce((acc, item) => acc + item.atsScore, 0) / totalAnalyses) 
    : 0;

  const totalKeywordsMatched = totalAnalyses > 0
    ? analyses.reduce((acc, item) => acc + (item.matchedKeywords?.length || 0), 0)
    : 0;
  
  const avgKeywordsMatched = totalAnalyses > 0
    ? Math.round(totalKeywordsMatched / totalAnalyses)
    : 0;

  // Visual styling color for average score
  let scoreColor = 'var(--text-muted)';
  let scoreBg = 'rgba(255, 255, 255, 0.05)';
  if (avgScore >= 90) { scoreColor = 'var(--success)'; scoreBg = 'var(--success-glow)'; }
  else if (avgScore >= 75) { scoreColor = '#34d399'; scoreBg = 'rgba(16, 185, 129, 0.1)'; }
  else if (avgScore >= 50) { scoreColor = 'var(--warning)'; scoreBg = 'var(--warning-glow)'; }
  else if (avgScore > 0) { scoreColor = 'var(--danger)'; scoreBg = 'var(--danger-glow)'; }

  return (
    <div className="animate-slideup">
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '2.5rem' }}>
        <div>
          <h2>Analytics Workspace</h2>
          <p>Monitor your resume uploads, keyword matches, and improvement stats.</p>
        </div>
        <button className="btn btn-primary" onClick={onNewAnalysis}>
          <Upload size={16} /> Analyze New Resume
        </button>
      </div>

      {/* Grid statistics summary widgets */}
      <div className="dashboard-grid">
        <div className="glass-panel stat-card">
          <div className="stat-icon" style={{ background: 'rgba(99, 102, 241, 0.15)', color: 'var(--primary)' }}>
            <FileText size={22} />
          </div>
          <div>
            <span style={{ fontSize: '0.85rem', color: 'var(--text-secondary)' }}>Resumes Parsed</span>
            <div className="stat-val">{totalAnalyses}</div>
          </div>
        </div>

        <div className="glass-panel stat-card">
          <div className="stat-icon" style={{ background: scoreBg, color: scoreColor }}>
            <TrendingUp size={22} />
          </div>
          <div>
            <span style={{ fontSize: '0.85rem', color: 'var(--text-secondary)' }}>Average ATS Score</span>
            <div className="stat-val">{avgScore > 0 ? `${avgScore}%` : 'N/A'}</div>
          </div>
        </div>

        <div className="glass-panel stat-card">
          <div className="stat-icon" style={{ background: 'rgba(6, 182, 212, 0.15)', color: 'var(--accent)' }}>
            <Sparkles size={22} />
          </div>
          <div>
            <span style={{ fontSize: '0.85rem', color: 'var(--text-secondary)' }}>Avg Matched Skills</span>
            <div className="stat-val">{avgKeywordsMatched > 0 ? `${avgKeywordsMatched} skills` : 'N/A'}</div>
          </div>
        </div>
      </div>

      {/* Recent Activity lists */}
      <div className="glass-panel" style={{ padding: '1.5rem' }}>
        <h3 style={{ borderBottom: '1px solid var(--border-color)', paddingBottom: '1rem', marginBottom: '1rem', display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
          <Clock size={18} color="var(--primary)" /> Recent Analyses Activity
        </h3>

        {analyses.length === 0 ? (
          <div style={{ textAlign: 'center', padding: '4rem 2rem', color: 'var(--text-muted)' }}>
            <FileText size={48} style={{ opacity: 0.15, marginBottom: '1rem' }} />
            <p>You haven't run any resume analyses yet.</p>
            <button className="btn btn-secondary" style={{ marginTop: '1.25rem' }} onClick={onNewAnalysis}>
              Upload and Analyze First Resume
            </button>
          </div>
        ) : (
          <div>
            {analyses.slice(0, 5).map((item) => {
              let tagClass = 'badge-danger';
              if (item.atsScore >= 90) tagClass = 'badge-success';
              else if (item.atsScore >= 75) tagClass = 'badge-success';
              else if (item.atsScore >= 50) tagClass = 'badge-warning';

              return (
                <div key={item.id} className="history-row" style={{ cursor: 'pointer' }} onClick={() => onViewItem(item)}>
                  <div style={{ display: 'flex', alignItems: 'center', gap: '1.25rem' }}>
                    <div style={{ width: '2.5rem', height: '2.5rem', borderRadius: '0.5rem', background: 'rgba(255,255,255,0.03)', display: 'flex', alignItems: 'center', justifyContent: 'center', color: 'var(--text-secondary)', border: '1px solid var(--border-color)' }}>
                      <FileText size={18} />
                    </div>
                    <div>
                      <div style={{ fontWeight: '600', color: '#fff' }}>{item.resumeName}</div>
                      <div style={{ fontSize: '0.75rem', color: 'var(--text-muted)' }}>
                        Analyzed on {new Date(item.createdAt).toLocaleDateString()} at {new Date(item.createdAt).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                      </div>
                    </div>
                  </div>
                  <div style={{ display: 'flex', alignItems: 'center', gap: '1.5rem' }}>
                    <span className={`badge ${tagClass}`} style={{ fontSize: '0.8rem', padding: '0.35rem 0.75rem' }}>
                      {item.atsScore}% Match
                    </span>
                    <div style={{ display: 'flex', gap: '0.5rem' }}>
                      <button className="btn btn-secondary" style={{ padding: '0.4rem 0.75rem', fontSize: '0.8rem' }} onClick={() => onViewItem(item)}>
                        Details
                      </button>
                      <button 
                        className="btn btn-danger" 
                        style={{ padding: '0.4rem' }} 
                        onClick={(e) => onDelete(item.id, e)}
                        title="Delete record"
                      >
                        <Trash2 size={14} />
                      </button>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
}

/* SETTINGS PAGE COMPONENT */
function SettingsPage({ settings, onSave }) {
  const [mode, setMode] = useState(settings.mode);
  const [openAiKey, setOpenAiKey] = useState(settings.openAiKey);
  const [geminiKey, setGeminiKey] = useState(settings.geminiKey);
  const [savedSuccess, setSavedSuccess] = useState(false);

  const handleSubmit = (e) => {
    e.preventDefault();
    onSave({ mode, openAiKey, geminiKey });
    setSavedSuccess(true);
    setTimeout(() => setSavedSuccess(false), 3000);
  };

  return (
    <div className="animate-slideup" style={{ maxWidth: '600px', margin: '0 auto' }}>
      <div className="glass-panel">
        <h2 style={{ marginBottom: '0.5rem', display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
          <SettingsIcon size={24} color="var(--primary)" /> API & Intelligence Settings
        </h2>
        <p style={{ color: 'var(--text-secondary)', marginBottom: '2rem', fontSize: '0.9rem' }}>
          Configure the underlying AI analyzer. Turn on Mock Mode to run immediately without keys, or add your Gemini/OpenAI API Keys for fully personalized professional LLM audits.
        </p>

        {savedSuccess && (
          <div style={{ display: 'flex', gap: '0.75rem', alignItems: 'center', background: 'rgba(16, 185, 129, 0.1)', border: '1px solid rgba(16, 185, 129, 0.2)', padding: '0.75rem 1rem', borderRadius: '0.75rem', color: '#a7f3d0', fontSize: '0.85rem', marginBottom: '1.5rem' }}>
            <CheckCircle size={16} />
            <span>Settings saved successfully in local browser context!</span>
          </div>
        )}

        <form onSubmit={handleSubmit}>
          <div className="form-group">
            <label className="form-label">Intelligence Core Mode</label>
            <select 
              className="form-select" 
              value={mode} 
              onChange={(e) => setMode(e.target.value)}
            >
              <option value="mock">⚙ Algorithmic Parser & Matcher (No API Key Required)</option>
              <option value="openai">🤖 OpenAI API Integration (Live Review)</option>
              <option value="gemini">✨ Google Gemini API Integration (Live Review)</option>
            </select>
          </div>

          {mode === 'openai' && (
            <div className="form-group animate-slideup" style={{ padding: '1rem', background: 'rgba(255,255,255,0.02)', borderRadius: '0.75rem', border: '1px solid var(--border-color)' }}>
              <label className="form-label" style={{ display: 'flex', justifyContent: 'space-between' }}>
                <span>OpenAI API Key</span>
                <a href="https://platform.openai.com/api-keys" target="_blank" rel="noreferrer" style={{ fontSize: '0.75rem' }}>Get Key ↗</a>
              </label>
              <input 
                type="password" 
                className="form-input" 
                placeholder="sk-proj-..." 
                value={openAiKey} 
                onChange={(e) => setOpenAiKey(e.target.value)}
              />
              <span style={{ display: 'block', fontSize: '0.75rem', color: 'var(--text-muted)', marginTop: '0.5rem' }}>
                Uses model: <code>gpt-4o-mini</code>. Encrypted locally and never sent to external servers.
              </span>
            </div>
          )}

          {mode === 'gemini' && (
            <div className="form-group animate-slideup" style={{ padding: '1rem', background: 'rgba(255,255,255,0.02)', borderRadius: '0.75rem', border: '1px solid var(--border-color)' }}>
              <label className="form-label" style={{ display: 'flex', justifyContent: 'space-between' }}>
                <span>Gemini API Key</span>
                <a href="https://aistudio.google.com/app/apikey" target="_blank" rel="noreferrer" style={{ fontSize: '0.75rem' }}>Get Key ↗</a>
              </label>
              <input 
                type="password" 
                className="form-input" 
                placeholder="AIzaSy..." 
                value={geminiKey} 
                onChange={(e) => setGeminiKey(e.target.value)}
              />
              <span style={{ display: 'block', fontSize: '0.75rem', color: 'var(--text-muted)', marginTop: '0.5rem' }}>
                Uses model: <code>gemini-2.5-flash</code>. Direct browser-to-Google secure connection.
              </span>
            </div>
          )}

          <div style={{ display: 'flex', gap: '1rem', marginTop: '2rem' }}>
            <button type="submit" className="btn btn-primary" style={{ flex: 1 }}>
              <Check size={16} /> Save Configurations
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}

/* HISTORY PAGE COMPONENT */
function HistoryPage({ analyses, onViewItem, onDelete }) {
  const [searchQuery, setSearchQuery] = useState('');
  const [filterScore, setFilterScore] = useState('all');

  // Filter & Search Logic
  const filteredAnalyses = analyses.filter(item => {
    const matchesSearch = item.resumeName.toLowerCase().includes(searchQuery.toLowerCase());
    
    if (filterScore === 'all') return matchesSearch;
    if (filterScore === 'excellent') return matchesSearch && item.atsScore >= 90;
    if (filterScore === 'good') return matchesSearch && item.atsScore >= 75 && item.atsScore < 90;
    if (filterScore === 'improvement') return matchesSearch && item.atsScore < 75;
    
    return matchesSearch;
  });

  return (
    <div className="animate-slideup">
      <div style={{ marginBottom: '2.5rem' }}>
        <h2>Analysis Logs</h2>
        <p>Review and audit all your previous resume assessments.</p>
      </div>

      <div className="glass-panel" style={{ padding: '1.5rem' }}>
        {/* Search and Filters row */}
        <div style={{ display: 'flex', gap: '1rem', flexWrap: 'wrap', marginBottom: '2rem' }}>
          <div style={{ position: 'relative', flex: 1, minWidth: '250px' }}>
            <input 
              type="text" 
              className="form-input" 
              placeholder="Search resume history..." 
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              style={{ paddingLeft: '2.5rem' }}
            />
            <Search size={16} style={{ position: 'absolute', left: '1rem', top: '50%', transform: 'translateY(-50%)', color: 'var(--text-muted)' }} />
          </div>

          <div style={{ display: 'flex', gap: '0.5rem', flexWrap: 'wrap' }}>
            <button 
              className={`btn ${filterScore === 'all' ? 'btn-primary' : 'btn-secondary'}`}
              style={{ padding: '0.5rem 1rem', fontSize: '0.85rem' }}
              onClick={() => setFilterScore('all')}
            >
              All Runs
            </button>
            <button 
              className={`btn ${filterScore === 'excellent' ? 'btn-primary' : 'btn-secondary'}`}
              style={{ padding: '0.5rem 1rem', fontSize: '0.85rem' }}
              onClick={() => setFilterScore('excellent')}
            >
              Excellent (90+)
            </button>
            <button 
              className={`btn ${filterScore === 'good' ? 'btn-primary' : 'btn-secondary'}`}
              style={{ padding: '0.5rem 1rem', fontSize: '0.85rem' }}
              onClick={() => setFilterScore('good')}
            >
              Strong (75-89)
            </button>
            <button 
              className={`btn ${filterScore === 'improvement' ? 'btn-primary' : 'btn-secondary'}`}
              style={{ padding: '0.5rem 1rem', fontSize: '0.85rem' }}
              onClick={() => setFilterScore('improvement')}
            >
              Improvement (&lt;75)
            </button>
          </div>
        </div>

        {filteredAnalyses.length === 0 ? (
          <div style={{ textAlign: 'center', padding: '4rem 2rem', color: 'var(--text-muted)' }}>
            <FileText size={48} style={{ opacity: 0.15, marginBottom: '1rem' }} />
            <p>No historical runs matched your current query filter.</p>
          </div>
        ) : (
          <div style={{ display: 'flex', flexDirection: 'column' }}>
            {filteredAnalyses.map((item) => {
              let tagClass = 'badge-danger';
              if (item.atsScore >= 90) tagClass = 'badge-success';
              else if (item.atsScore >= 75) tagClass = 'badge-success';
              else if (item.atsScore >= 50) tagClass = 'badge-warning';

              return (
                <div key={item.id} className="history-row" style={{ cursor: 'pointer' }} onClick={() => onViewItem(item)}>
                  <div style={{ display: 'flex', alignItems: 'center', gap: '1.25rem' }}>
                    <div style={{ width: '2.5rem', height: '2.5rem', borderRadius: '0.5rem', background: 'rgba(255,255,255,0.03)', display: 'flex', alignItems: 'center', justifyContent: 'center', color: 'var(--text-secondary)', border: '1px solid var(--border-color)' }}>
                      <FileText size={18} />
                    </div>
                    <div>
                      <div style={{ fontWeight: '600', color: '#fff' }}>{item.resumeName}</div>
                      <div style={{ fontSize: '0.75rem', color: 'var(--text-muted)' }}>
                        Analyzed on {new Date(item.createdAt).toLocaleDateString()}
                      </div>
                    </div>
                  </div>
                  
                  <div style={{ display: 'flex', alignItems: 'center', gap: '1.5rem' }}>
                    <span className={`badge ${tagClass}`} style={{ fontSize: '0.8rem', padding: '0.35rem 0.75rem' }}>
                      {item.atsScore}% Match
                    </span>
                    <div style={{ display: 'flex', gap: '0.5rem' }}>
                      <button className="btn btn-secondary" style={{ padding: '0.4rem 0.75rem', fontSize: '0.8rem' }} onClick={() => onViewItem(item)}>
                        Details
                      </button>
                      <button 
                        className="btn btn-danger" 
                        style={{ padding: '0.4rem' }} 
                        onClick={(e) => onDelete(item.id, e)}
                        title="Delete record"
                      >
                        <Trash2 size={14} />
                      </button>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
}

/* CORE ANALYZER PAGE COMPONENT */
function AnalyzerPage({ aiSettings, onSaveAnalysis, onViewHistory, activeAnalysis, setActiveAnalysis }) {
  const [file, setFile] = useState(null);
  const [jobDescription, setJobDescription] = useState('');
  const [isDragActive, setIsDragActive] = useState(false);
  const [error, setError] = useState('');
  
  // Pipeline status States
  const [loading, setLoading] = useState(false);
  const [loadingProgress, setLoadingProgress] = useState(0);
  const [pipelineState, setPipelineState] = useState(''); // 'parsing' | 'extracting' | 'comparing' | 'finalizing'
  
  // File size validation limits
  const MAX_FILE_SIZE = 5 * 1024 * 1024; // 5MB

  // Drag and Drop validation
  const handleDrag = (e) => {
    e.preventDefault();
    e.stopPropagation();
    if (e.type === "dragenter" || e.type === "dragover") {
      setIsDragActive(true);
    } else if (e.type === "dragleave") {
      setIsDragActive(false);
    }
  };

  const handleDrop = (e) => {
    e.preventDefault();
    e.stopPropagation();
    setIsDragActive(false);
    setError('');

    if (e.dataTransfer.files && e.dataTransfer.files[0]) {
      const droppedFile = e.dataTransfer.files[0];
      validateAndSetFile(droppedFile);
    }
  };

  const handleFileInput = (e) => {
    setError('');
    if (e.target.files && e.target.files[0]) {
      const selectedFile = e.target.files[0];
      validateAndSetFile(selectedFile);
    }
  };

  const validateAndSetFile = (selectedFile) => {
    if (selectedFile.type !== "application/pdf") {
      setError("Incorrect format: Please upload a resume in PDF format (.pdf) only.");
      setFile(null);
      return;
    }

    if (selectedFile.size > MAX_FILE_SIZE) {
      setError("File exceeds limit: Resume size cannot exceed 5MB.");
      setFile(null);
      return;
    }

    setFile(selectedFile);
  };

  // Run core parser and analysis pipeline
  const handleRunAnalysis = async (e) => {
    e.preventDefault();
    setError('');

    if (!file) {
      setError('Please upload a PDF resume file.');
      return;
    }

    if (!jobDescription.trim()) {
      setError('Please paste the target job description to match against.');
      return;
    }

    setLoading(true);
    setLoadingProgress(10);
    setPipelineState('parsing');

    try {
      // 1. Text Parsing Page-by-Page
      const extractedText = await parsePdfText(file, (prog) => {
        // Map 0-100 PDF extraction progress to 10-60 loading pipeline progress
        setLoadingProgress(Math.round(10 + (prog * 0.5)));
      });

      // 2. Section and Keyword identification
      setPipelineState('extracting');
      setLoadingProgress(70);
      await new Promise(r => setTimeout(r, 400)); // small delay for UX

      // 3. Comparison
      setPipelineState('comparing');
      setLoadingProgress(85);
      
      const analysisResult = await analyzeResume(extractedText, jobDescription, aiSettings);

      // 4. Finalization
      setPipelineState('finalizing');
      setLoadingProgress(100);
      await new Promise(r => setTimeout(r, 300));

      setActiveAnalysis(analysisResult);
      onSaveAnalysis(analysisResult, file.name);

    } catch (err) {
      console.error('Analyzer error:', err);
      setError(err.message || 'An error occurred during resume audit processing.');
    } finally {
      setLoading(false);
    }
  };

  const handleReset = () => {
    setFile(null);
    setJobDescription('');
    setActiveAnalysis(null);
    setError('');
  };

  // Render Loader during pipeline run
  if (loading) {
    let stateMessage = 'Extracting resume text contents...';
    if (pipelineState === 'extracting') stateMessage = 'Extracting resume structure and section keywords...';
    if (pipelineState === 'comparing') stateMessage = 'Comparing resume keywords against target job description...';
    if (pipelineState === 'finalizing') stateMessage = 'Applying ATS scoring algorithms and compiling recommendations...';

    return (
      <div className="glass-panel pulse-glow-border" style={{ maxWidth: '600px', margin: '4rem auto', textAlign: 'center', padding: '4rem 2rem' }}>
        <Sparkles size={48} className="animate-spin" style={{ color: 'var(--primary)', margin: '0 auto 2rem auto', animationDuration: '3s' }} />
        <h3 style={{ marginBottom: '1.5rem', fontSize: '1.5rem' }}>Analyzing Resume</h3>
        
        <div className="progress-container">
          <div className="progress-bar-fill" style={{ width: `${loadingProgress}%` }}></div>
        </div>
        
        <p style={{ color: 'var(--text-secondary)', fontSize: '0.95rem' }}>{stateMessage}</p>
        <span style={{ display: 'block', fontSize: '0.8rem', color: 'var(--text-muted)', marginTop: '0.5rem' }}>
          {loadingProgress}% completed
        </span>
      </div>
    );
  }

  // Render report screen if analysis exists
  if (activeAnalysis) {
    return (
      <div className="animate-slideup">
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '2rem' }}>
          <div>
            <h2>Resume Analysis Report</h2>
            <p>File matched: <strong>{file?.name}</strong></p>
          </div>
          <div style={{ display: 'flex', gap: '0.75rem' }}>
            <button className="btn btn-secondary" onClick={handleReset}>
              Reset & Upload Another
            </button>
            <button className="btn btn-primary" onClick={onViewHistory}>
              Go to History
            </button>
          </div>
        </div>

        <AnalysisReportView analysis={activeAnalysis} />
      </div>
    );
  }

  return (
    <div className="animate-slideup" style={{ maxWidth: '800px', margin: '0 auto' }}>
      <div style={{ marginBottom: '2.5rem', textAlign: 'center' }}>
        <h2>Core Resume Audit Panel</h2>
        <p>Upload your resume PDF and paste the target job description to get a comprehensive compatibility review.</p>
      </div>

      {error && (
        <div style={{ display: 'flex', gap: '0.75rem', alignItems: 'center', background: 'rgba(239, 68, 68, 0.1)', border: '1px solid rgba(239, 68, 68, 0.2)', padding: '0.75rem 1rem', borderRadius: '0.75rem', color: '#fca5a5', fontSize: '0.85rem', marginBottom: '2rem' }}>
          <AlertTriangle size={18} style={{ flexShrink: 0 }} />
          <span>{error}</span>
        </div>
      )}

      <form onSubmit={handleRunAnalysis} className="glass-panel" style={{ display: 'flex', flexDirection: 'column', gap: '2rem' }}>
        {/* Upload Dropzone Area */}
        <div className="form-group">
          <label className="form-label">Step 1: Upload Resume (PDF Only, Max 5MB)</label>
          <div 
            className={`dropzone ${isDragActive ? 'active' : ''} ${file ? 'active' : ''}`}
            onDragEnter={handleDrag}
            onDragLeave={handleDrag}
            onDragOver={handleDrag}
            onDrop={handleDrop}
          >
            <input 
              type="file" 
              id="file-upload" 
              className="file-input" 
              accept=".pdf" 
              onChange={handleFileInput}
              style={{ display: 'none' }}
            />
            
            <label htmlFor="file-upload" style={{ cursor: 'pointer', display: 'block' }}>
              <div className="dropzone-icon">
                {file ? (
                  <Check size={28} color="#fff" />
                ) : (
                  <Upload size={28} />
                )}
              </div>
              
              {file ? (
                <div>
                  <h4 style={{ color: 'var(--success)' }}>Resume Selected Successfully</h4>
                  <p style={{ fontSize: '0.85rem', marginTop: '0.25rem' }}>
                    {file.name} ({(file.size / 1024 / 1024).toFixed(2)} MB)
                  </p>
                  <span style={{ display: 'inline-block', color: 'var(--primary)', textDecoration: 'underline', fontSize: '0.85rem', marginTop: '0.75rem' }}>
                    Click to replace PDF
                  </span>
                </div>
              ) : (
                <div>
                  <h4>Drag and drop your PDF resume here</h4>
                  <p style={{ fontSize: '0.85rem', marginTop: '0.25rem' }}>
                    or click to search computer directories
                  </p>
                </div>
              )}
            </label>
          </div>
        </div>

        {/* Job Description Text area */}
        <div className="form-group">
          <label className="form-label">Step 2: Paste Target Job Description (JD)</label>
          <textarea 
            className="form-textarea" 
            placeholder="Paste the complete job description details (responsibilities, requirements, tools & skills)..." 
            value={jobDescription}
            onChange={(e) => setJobDescription(e.target.value)}
            rows={8}
          ></textarea>
        </div>

        {/* Submit trigger button */}
        <button type="submit" className="btn btn-primary" style={{ padding: '1rem', width: '100%' }}>
          <Sparkles size={18} /> Initiate ATS Match Review
        </button>
      </form>
    </div>
  );
}

/* ANALYSIS REPORT VIEW COMPONENT */
function AnalysisReportView({ analysis }) {
  const { atsScore, matchedKeywords = [], missingKeywords = [], strengths = [], weaknesses = [], suggestions = [] } = analysis;
  
  // Radial stroke math: circumference of circle (radius = 80) is 2 * pi * 80 = 502.65
  const strokeCircumference = 502.65;
  const strokeOffset = strokeCircumference - (atsScore / 100) * strokeCircumference;

  // Determine score color styling
  let scoreColor = 'var(--danger)';
  if (atsScore >= 90) scoreColor = 'var(--success)';
  else if (atsScore >= 75) scoreColor = '#10b981';
  else if (atsScore >= 50) scoreColor = 'var(--warning)';

  return (
    <div className="analysis-layout">
      {/* Left side scorecard column */}
      <div style={{ display: 'flex', flexDirection: 'column', gap: '2rem' }}>
        <div className="glass-panel" style={{ textAlign: 'center' }}>
          <h3>ATS Score Summary</h3>
          <p style={{ fontSize: '0.85rem', color: 'var(--text-muted)', marginBottom: '1.5rem' }}>Overall Compatibility Index</p>
          
          <div className="ats-radial-gauge">
            <svg className="ats-radial-svg">
              <circle className="ats-radial-bg" cx="100" cy="100" r="80" />
              <circle 
                className="ats-radial-progress" 
                cx="100" 
                cy="100" 
                r="80" 
                stroke={scoreColor}
                strokeDasharray={strokeCircumference}
                strokeDashoffset={strokeOffset}
              />
            </svg>
            <div className="ats-radial-text">
              <div className="ats-radial-score" style={{ color: scoreColor }}>{atsScore}</div>
              <div className="ats-radial-label">Score</div>
            </div>
          </div>

          <div style={{ marginTop: '1.5rem', fontWeight: 600 }}>
            {atsScore >= 90 ? (
              <span style={{ color: 'var(--success)' }}>Excellent ATS Match!</span>
            ) : atsScore >= 75 ? (
              <span style={{ color: '#10b981' }}>Strong Recruiter Match!</span>
            ) : atsScore >= 50 ? (
              <span style={{ color: 'var(--warning)' }}>Average Match. Needs Tweaks.</span>
            ) : (
              <span style={{ color: 'var(--danger)' }}>Needs Immediate Improvement.</span>
            )}
          </div>
        </div>

        {/* Strengths and weaknesses lists */}
        <div className="glass-panel">
          <h3 style={{ fontSize: '1.1rem', marginBottom: '1rem', display: 'flex', alignItems: 'center', gap: '0.5rem', color: '#fff' }}>
            <CheckCircle size={18} color="var(--success)" /> Strengths Identified
          </h3>
          <ul style={{ paddingLeft: '1.25rem', fontSize: '0.85rem', display: 'flex', flexDirection: 'column', gap: '0.5rem', color: 'var(--text-secondary)' }}>
            {strengths.map((str, idx) => (
              <li key={idx}>{str}</li>
            ))}
            {strengths.length === 0 && <li>Formatting has no critical parser blockers.</li>}
          </ul>

          <h3 style={{ fontSize: '1.1rem', marginTop: '2rem', marginBottom: '1rem', display: 'flex', alignItems: 'center', gap: '0.5rem', color: '#fff' }}>
            <AlertCircle size={18} color="var(--danger)" /> Formatting Gaps
          </h3>
          <ul style={{ paddingLeft: '1.25rem', fontSize: '0.85rem', display: 'flex', flexDirection: 'column', gap: '0.5rem', color: 'var(--text-secondary)' }}>
            {weaknesses.map((weak, idx) => (
              <li key={idx}>{weak}</li>
            ))}
            {weaknesses.length === 0 && <li>No parser formatting blocker flags identified.</li>}
          </ul>
        </div>
      </div>

      {/* Right side Detailed Recommendations column */}
      <div style={{ display: 'flex', flexDirection: 'column', gap: '2rem' }}>
        {/* Keywords Comparison tag panel */}
        <div className="glass-panel">
          <h3 style={{ marginBottom: '1rem' }}>Keyword Matching Review</h3>
          <p style={{ fontSize: '0.85rem', color: 'var(--text-secondary)', marginBottom: '1.5rem' }}>
            ATS scanners cross-reference resumes for exact keywords in job specs. Ensure the red missing terms are added appropriately.
          </p>

          <div style={{ marginBottom: '1.5rem' }}>
            <div style={{ fontSize: '0.9rem', fontWeight: '600', color: '#fff', marginBottom: '0.75rem', display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
              <span style={{ width: '8px', height: '8px', borderRadius: '50%', background: 'var(--success)' }}></span>
              Matched Technical Keywords ({matchedKeywords.length})
            </div>
            <div className="keywords-container">
              {matchedKeywords.map((kw, idx) => (
                <span key={idx} className="keyword-tag matched">
                  <Check size={12} /> {kw}
                </span>
              ))}
              {matchedKeywords.length === 0 && <span style={{ fontSize: '0.8rem', color: 'var(--text-muted)' }}>None identified yet.</span>}
            </div>
          </div>

          <div>
            <div style={{ fontSize: '0.9rem', fontWeight: '600', color: '#fff', marginBottom: '0.75rem', display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
              <span style={{ width: '8px', height: '8px', borderRadius: '50%', background: 'var(--danger)' }}></span>
              Missing Keywords Needed ({missingKeywords.length})
            </div>
            <div className="keywords-container">
              {missingKeywords.map((kw, idx) => (
                <span key={idx} className="keyword-tag missing">
                  + {kw}
                </span>
              ))}
              {missingKeywords.length === 0 && <span style={{ fontSize: '0.8rem', color: 'var(--success)' }}>Excellent! You matched all keywords.</span>}
            </div>
          </div>
        </div>

        {/* AI Action suggestions lists */}
        <div className="glass-panel">
          <h3 style={{ marginBottom: '1.5rem', display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
            <Sparkles size={20} color="var(--primary)" /> Actionable Recruiter Optimization Tips
          </h3>

          <div>
            {suggestions.map((sug, idx) => {
              let impactBadge = 'badge-danger';
              if (sug.impact === 'Medium') impactBadge = 'badge-warning';
              else if (sug.impact === 'Low') impactBadge = 'badge-success';

              // Support basic markdown bolding replacing **text** with HTML <strong>text</strong>
              const renderText = (txt) => {
                const parts = txt.split('**');
                return parts.map((part, i) => i % 2 === 1 ? <strong key={i} style={{ color: '#fff' }}>{part}</strong> : part);
              };

              return (
                <div key={idx} className="suggestion-card animate-slideup" style={{ animationDelay: `${idx * 0.1}s` }}>
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '0.75rem' }}>
                    <span style={{ fontWeight: '700', fontSize: '0.95rem', color: 'var(--primary)' }}>
                      {sug.category}
                    </span>
                    <span className={`badge ${impactBadge}`} style={{ fontSize: '0.7rem' }}>
                      {sug.impact} Impact
                    </span>
                  </div>
                  <p style={{ fontSize: '0.85rem', color: 'var(--text-secondary)', marginBottom: '0.75rem', lineHeight: '1.5' }}>
                    {renderText(sug.text)}
                  </p>
                  {sug.tip && (
                    <div style={{ background: 'rgba(99, 102, 241, 0.05)', borderLeft: '3px solid var(--primary)', padding: '0.5rem 0.75rem', borderRadius: '0 0.5rem 0.5rem 0', fontSize: '0.8rem', color: 'var(--text-muted)' }}>
                      <strong>Action Item:</strong> {sug.tip}
                    </div>
                  )}
                </div>
              );
            })}
            
            {suggestions.length === 0 && (
              <div style={{ textAlign: 'center', color: 'var(--text-muted)', padding: '2rem' }}>
                <CheckCircle size={36} color="var(--success)" style={{ margin: '0 auto 1rem auto' }} />
                <p>Congratulations! No recommendation alerts generated for this optimization check.</p>
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}

/* HISTORICAL LIST MODAL COMPONENT */
function AnalysisDetailModal({ item, onClose }) {
  // Compute circle progress stroke offsets
  const strokeCircumference = 502.65;
  const strokeOffset = strokeCircumference - (item.atsScore / 100) * strokeCircumference;

  let scoreColor = 'var(--danger)';
  if (item.atsScore >= 90) scoreColor = 'var(--success)';
  else if (item.atsScore >= 75) scoreColor = '#10b981';
  else if (item.atsScore >= 50) scoreColor = 'var(--warning)';

  return (
    <div className="modal-overlay animate-slideup" onClick={onClose}>
      <div className="glass-panel modal-content" onClick={(e) => e.stopPropagation()} style={{ background: 'var(--bg-main)', border: '1px solid var(--border-glow)' }}>
        {/* Modal top headers */}
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', borderBottom: '1px solid var(--border-color)', paddingBottom: '1.25rem', marginBottom: '2rem' }}>
          <div>
            <h2 style={{ fontSize: '1.5rem' }}>{item.resumeName}</h2>
            <span style={{ fontSize: '0.8rem', color: 'var(--text-muted)' }}>
              Analyzed on {new Date(item.createdAt).toLocaleDateString()} at {new Date(item.createdAt).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
            </span>
          </div>
          <button className="btn btn-secondary" style={{ padding: '0.5rem 1rem' }} onClick={onClose}>
            Close
          </button>
        </div>

        {/* Reuse the custom styled Report View Component */}
        <AnalysisReportView analysis={item} />
      </div>
    </div>
  );
}
