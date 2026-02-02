import { useState, useEffect, createContext, useContext } from 'react';
import { BrowserRouter, Routes, Route, Navigate, useNavigate } from 'react-router-dom';
import axios from 'axios';
import './index.css';

// --- Auth Context ---
const AuthContext = createContext(null);
const API_URL = 'http://localhost:3000/api';

export const AuthProvider = ({ children }) => {
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const token = localStorage.getItem('token');
    const savedUser = localStorage.getItem('user');
    if (token && savedUser) {
      setUser(JSON.parse(savedUser));
      axios.defaults.headers.common['Authorization'] = `Bearer ${token}`;
    }
    setLoading(false);
  }, []);

  const login = (token, userData) => {
    localStorage.setItem('token', token);
    localStorage.setItem('user', JSON.stringify(userData));
    axios.defaults.headers.common['Authorization'] = `Bearer ${token}`;
    setUser(userData);
  };

  const logout = () => {
    localStorage.removeItem('token');
    localStorage.removeItem('user');
    setUser(null);
  };

  return (
    <AuthContext.Provider value={{ user, login, logout, loading }}>
      {!loading && children}
    </AuthContext.Provider>
  );
};

export const useAuth = () => useContext(AuthContext);

// --- Components ---

function PrivateRoute({ children, roles }) {
  const { user } = useAuth();
  if (!user) return <Navigate to="/login" />;
  if (roles && !roles.includes(user.role)) return (
    <div className="flex items-center justify-center h-full">
      <div className="sci-fi-panel p-10 text-red-500 font-bold text-center border-red-500">
        Access Denied: You need {roles.join(' or ')} permissions.
      </div>
    </div>
  );
  return children;
}

// --- Pages (Placeholders for now) ---
import Login from './pages/Login';
import Register from './pages/Register';
import Dashboard from './pages/Dashboard';

function App() {
  return (
    <AuthProvider>
      <BrowserRouter>
        <div className="min-h-screen font-sans text-gray-100 flex flex-col">
          <nav className="hud-nav p-4 mb-4">
            <div className="container mx-auto flex justify-between items-center relative z-10">
              <h1 className="text-3xl font-bold tracking-widest text-[#00f3ff] uppercase hologram-text" style={{ fontFamily: 'Orbitron, sans-serif' }}>
                Claimify <span className="text-xs align-top opacity-70">Sys.Ver.2.0</span>
              </h1>
              <NavLinks />
            </div>
            {/* HUD Decorative Lines */}
            <div className="absolute top-0 left-0 w-32 h-full border-r border-[#00f3ff] opacity-20 transform -skew-x-12"></div>
            <div className="absolute bottom-0 right-10 w-64 h-2 bg-[#00f3ff] opacity-50"></div>
          </nav>

          <div className="container mx-auto p-6 flex-grow relative z-10">
            <Routes>
              <Route path="/login" element={<Login />} />
              <Route path="/register" element={<Register />} />
              <Route
                path="/dashboard"
                element={
                  <PrivateRoute>
                    <Dashboard />
                  </PrivateRoute>
                }
              />
              <Route path="*" element={<Navigate to="/login" />} />
            </Routes>
          </div>
        </div>
      </BrowserRouter>
    </AuthProvider>
  );
}

function NavLinks() {
  const { user, logout } = useAuth();
  const navigate = useNavigate();

  if (!user) return (
    <div className="flex gap-6">
      <button onClick={() => navigate('/login')} className="text-[#00f3ff] hover:text-white tracking-widest uppercase text-sm font-semibold transition-colors">Login</button>
      <button onClick={() => navigate('/register')} className="text-[#00f3ff] hover:text-white tracking-widest uppercase text-sm font-semibold transition-colors">Initialize</button>
    </div>
  );

  return (
    <div className="flex gap-8 items-center">
      <div className="text-right">
        <div className="text-[10px] text-[#00f3ff] tracking-[0.2em] uppercase opacity-70">Current User</div>
        <div className="text-white font-bold tracking-wider uppercase font-orbitron">{user.username}</div>
        <div className="text-xs text-gray-400 uppercase tracking-widest">[{user.role}]</div>
      </div>
      <div className="h-8 w-[1px] bg-[#00f3ff] opacity-30"></div>
      <button
        onClick={() => { logout(); navigate('/login'); }}
        className="sci-fi-button text-xs py-2 px-6 hover:bg-[#00f3ff] hover:text-black transition-all"
      >
        Terminate
      </button>
    </div>
  );
}

export default App;
