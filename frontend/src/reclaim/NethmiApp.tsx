// @ts-nocheck
import { useState, useEffect } from 'react';
import { Routes, Route, Navigate, useNavigate, useLocation } from 'react-router-dom';
import DashboardPage from './pages/nethmi/DashboardPage';
import ZoneBookingPage from './pages/nethmi/ZoneBookingPage';
import RiskDashboardPage from './pages/nethmi/RiskDashboardPage';
import DeviceMonitoringPage from './pages/nethmi/DeviceMonitoringPage';
import AlertsPage from './pages/nethmi/AlertsPage';
import StoredItemsPage from './pages/nethmi/StoredItemsPage';
import AdminPage from './pages/nethmi/AdminPage';
import NethmiLoginPage from './pages/nethmi/NethmiLoginPage';

export function getNethmiUser() {
  const raw = localStorage.getItem('nethmi_user');
  try { return raw ? JSON.parse(raw) : null; } catch { return null; }
}

const NAV_ITEMS = [
  { path: '/reclaim/nethmi', label: 'Dashboard', icon: '📊', exact: true },
  { path: '/reclaim/nethmi/zone-booking', label: 'Zone Booking', icon: '📅' },
  { path: '/reclaim/nethmi/risk', label: 'Risk Dashboard', icon: '⚠️' },
  { path: '/reclaim/nethmi/devices', label: 'Devices', icon: '📡' },
  { path: '/reclaim/nethmi/alerts', label: 'Alerts', icon: '🔔' },
  { path: '/reclaim/nethmi/items', label: 'Lost & Found', icon: '🔍' },
];

function NethmiLayout({ children, user, onSignOut }) {
  const navigate = useNavigate();
  const location = useLocation();
  const [sidebarOpen, setSidebarOpen] = useState(true);

  return (
    <div className="flex h-screen bg-gray-100 font-sans">
      {/* Sidebar */}
      <aside className={`${sidebarOpen ? 'w-56' : 'w-16'} bg-slate-800 text-white flex flex-col transition-all duration-200 flex-shrink-0`}>
        <div className="flex items-center justify-between p-4 border-b border-slate-700">
          {sidebarOpen && <span className="font-bold text-sm text-blue-300">Zone Monitor</span>}
          <button onClick={() => setSidebarOpen(!sidebarOpen)} className="text-slate-400 hover:text-white text-lg">
            {sidebarOpen ? '◀' : '▶'}
          </button>
        </div>
        <nav className="flex-1 py-2">
          {NAV_ITEMS.map(item => {
            const active = item.exact
              ? location.pathname === item.path
              : location.pathname.startsWith(item.path);
            return (
              <button
                key={item.path}
                onClick={() => navigate(item.path)}
                className={`w-full flex items-center gap-3 px-4 py-2.5 text-sm transition-colors ${
                  active ? 'bg-blue-600 text-white' : 'text-slate-300 hover:bg-slate-700'
                }`}
              >
                <span className="text-base">{item.icon}</span>
                {sidebarOpen && <span>{item.label}</span>}
              </button>
            );
          })}
          {user?.role === 'admin' && (
            <button
              onClick={() => navigate('/reclaim/nethmi/admin')}
              className={`w-full flex items-center gap-3 px-4 py-2.5 text-sm transition-colors ${
                location.pathname.startsWith('/reclaim/nethmi/admin')
                  ? 'bg-blue-600 text-white'
                  : 'text-slate-300 hover:bg-slate-700'
              }`}
            >
              <span className="text-base">⚙️</span>
              {sidebarOpen && <span>Admin</span>}
            </button>
          )}
        </nav>
        {user && (
          <div className="p-3 border-t border-slate-700">
            {sidebarOpen && (
              <div className="text-xs text-slate-400 mb-2 truncate">{user.email || user.username}</div>
            )}
            <button
              onClick={onSignOut}
              className="w-full text-xs text-red-400 hover:text-red-300 text-left px-1"
            >
              {sidebarOpen ? 'Sign Out' : '↩'}
            </button>
          </div>
        )}
      </aside>

      {/* Main content */}
      <main className="flex-1 overflow-auto">
        <div className="p-6">{children}</div>
      </main>
    </div>
  );
}

export default function NethmiApp() {
  const navigate = useNavigate();
  const [user, setUser] = useState(getNethmiUser());
  const location = useLocation();

  const isLoginRoute = location.pathname === '/reclaim/nethmi/login';

  useEffect(() => {
    if (!user && !isLoginRoute) {
      navigate('/reclaim/nethmi/login');
    }
  }, [user, isLoginRoute, navigate]);

  const handleLogin = (userData, token) => {
    localStorage.setItem('nethmi_token', token);
    localStorage.setItem('nethmi_user', JSON.stringify(userData));
    setUser(userData);
    navigate('/reclaim/nethmi');
  };

  const handleSignOut = () => {
    localStorage.removeItem('nethmi_token');
    localStorage.removeItem('nethmi_user');
    setUser(null);
    navigate('/reclaim/nethmi/login');
  };

  if (isLoginRoute || !user) {
    return (
      <Routes>
        <Route path="login" element={<NethmiLoginPage onLogin={handleLogin} />} />
        <Route path="*" element={<Navigate to="/reclaim/nethmi/login" replace />} />
      </Routes>
    );
  }

  return (
    <NethmiLayout user={user} onSignOut={handleSignOut}>
      <Routes>
        <Route index element={<DashboardPage user={user} />} />
        <Route path="zone-booking" element={<ZoneBookingPage user={user} />} />
        <Route path="risk" element={<RiskDashboardPage />} />
        <Route path="devices" element={<DeviceMonitoringPage />} />
        <Route path="alerts" element={<AlertsPage />} />
        <Route path="items" element={<StoredItemsPage user={user} />} />
        {user?.role === 'admin' && <Route path="admin/*" element={<AdminPage user={user} />} />}
        <Route path="*" element={<Navigate to="/reclaim/nethmi" replace />} />
      </Routes>
    </NethmiLayout>
  );
}
