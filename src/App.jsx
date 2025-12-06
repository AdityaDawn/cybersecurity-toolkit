import { BrowserRouter as Router, Routes, Route, Link, Navigate } from 'react-router-dom';
import { Hero } from './components/Hero';
import { ToolsOverview } from './components/ToolsOverview';
import { FeaturesHighlight } from './components/FeaturesHighlight';
import { Footer } from './components/Footer';
import { Signup } from './pages/Signup';
import { Login } from './pages/Login';
import { AuthProvider, useAuth } from './contexts/AuthContext';
import { ProfileDropdown } from './components/ProfileDropdown';

// Home page component
function Home() {
  const { user, isAuthenticated, loading } = useAuth();

  return (
    <div className="min-h-screen bg-slate-950 text-slate-100">
      <header className="sticky top-0 z-20 border-b border-slate-800/80 bg-slate-950/90 backdrop-blur-xl">
        <div className="flex w-full items-center justify-between px-6 py-4 md:px-10">
          <Link to="/" className="flex items-center gap-3">
            <div className="relative flex h-10 w-10 items-center justify-center rounded-2xl bg-slate-900/90 border border-slate-700/80 shadow-inner shadow-slate-900/80">
              <span className="h-5 w-5 rounded-[0.95rem] border border-neon-cyan/70 bg-slate-900/80 shadow-neon-soft" />
            </div>
            <div className="leading-snug">
              <p className="text-sm font-semibold tracking-[0.3em] text-slate-200 uppercase md:text-base">
                Cybersecurity Toolkit
              </p>
              <p className="text-xs text-slate-400 md:text-sm">
                Browser‑native security utilities
              </p>
            </div>
          </Link>

          <nav className="flex items-center justify-end gap-4 md:gap-6 text-sm font-medium text-slate-200 md:text-base">
            <div className="hidden md:flex items-center gap-6">
              <a href="#tools" className="hover:text-neon-cyan transition-colors">
                Tools
              </a>
              <a href="#features" className="hover:text-neon-cyan transition-colors">
                Features
              </a>
              <a href="#" className="hover:text-neon-cyan transition-colors">
                Docs
              </a>
            </div>
            {loading ? (
              <span className="text-slate-400 text-sm">Loading...</span>
            ) : isAuthenticated && user ? (
              <ProfileDropdown />
            ) : (
              <div className="flex items-center gap-4">
                <Link to="/login" className="hover:text-neon-cyan transition-colors">
                  Login
                </Link>
                <Link to="/signup" className="hover:text-neon-cyan transition-colors">
                  Sign Up
                </Link>
              </div>
            )}
          </nav>
        </div>
      </header>

      <main>
        <Hero />
        <div id="tools">
          <ToolsOverview />
        </div>
        <div id="features">
          <FeaturesHighlight />
        </div>
      </main>

      <Footer />
    </div>
  );
}

// Protected route wrapper
function ProtectedRoute({ children }) {
  const { isAuthenticated, loading } = useAuth();

  if (loading) {
    return (
      <div className="min-h-screen bg-slate-950 flex items-center justify-center">
        <div className="text-slate-400">Loading...</div>
      </div>
    );
  }

  return isAuthenticated ? children : <Navigate to="/signup" replace />;
}

export function App() {
  return (
    <AuthProvider>
      <Router>
        <Routes>
          <Route path="/" element={<Home />} />
          <Route path="/signup" element={<Signup />} />
          <Route path="/login" element={<Login />} />
          {/* Add more routes here as needed */}
        </Routes>
      </Router>
    </AuthProvider>
  );
}
