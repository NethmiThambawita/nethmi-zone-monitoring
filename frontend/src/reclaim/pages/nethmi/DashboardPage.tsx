// @ts-nocheck
import { useEffect, useState } from 'react';
import nethmiApi from '../../api/nethmiApi';

function StatCard({ label, value, icon, color }) {
  const colors = {
    blue: 'bg-blue-50 border-blue-200 text-blue-700',
    red: 'bg-red-50 border-red-200 text-red-700',
    green: 'bg-green-50 border-green-200 text-green-700',
    yellow: 'bg-yellow-50 border-yellow-200 text-yellow-700',
    purple: 'bg-purple-50 border-purple-200 text-purple-700',
    gray: 'bg-gray-50 border-gray-200 text-gray-700',
  };
  return (
    <div className={`rounded-xl border p-4 flex items-center gap-4 ${colors[color] || colors.gray}`}>
      <div className="text-3xl">{icon}</div>
      <div>
        <div className="text-2xl font-bold">{value}</div>
        <div className="text-sm opacity-80">{label}</div>
      </div>
    </div>
  );
}

export default function DashboardPage({ user }) {
  const [stats, setStats] = useState({ devices: 0, alerts: 0, items: 0, zones: 0, users: 0, bookings: 0 });
  const [recentAlerts, setRecentAlerts] = useState([]);
  const [loading, setLoading] = useState(true);

  const isAdmin = user?.role === 'admin';

  useEffect(() => {
    fetchStats();
    const interval = setInterval(fetchStats, 30000);
    return () => clearInterval(interval);
  }, []);

  const fetchStats = async () => {
    try {
      const alertsRes = await nethmiApi.get('/alerts').catch(() => ({ data: [] }));
      const alerts = Array.isArray(alertsRes.data) ? alertsRes.data : [];
      setRecentAlerts(alerts.slice(0, 5));

      if (isAdmin) {
        const [usersRes, bookingsRes, zonesRes] = await Promise.all([
          nethmiApi.get('/auth/users').catch(() => ({ data: [] })),
          nethmiApi.get('/bookings').catch(() => ({ data: [] })),
          nethmiApi.get('/risk/zones').catch(() => ({ data: [] })),
        ]);
        setStats({
          alerts: alerts.length,
          users: Array.isArray(usersRes.data) ? usersRes.data.length : 0,
          bookings: Array.isArray(bookingsRes.data) ? bookingsRes.data.length : 0,
          zones: Array.isArray(zonesRes.data) ? zonesRes.data.length : 0,
        });
      } else {
        const [devicesRes, itemsRes] = await Promise.all([
          nethmiApi.get('/devices').catch(() => ({ data: [] })),
          nethmiApi.get('/stored-items').catch(() => ({ data: [] })),
        ]);
        setStats({
          alerts: alerts.length,
          devices: Array.isArray(devicesRes.data) ? devicesRes.data.length : 0,
          items: Array.isArray(itemsRes.data) ? itemsRes.data.length : 0,
          zones: 5,
        });
      }
    } catch (e) {
      console.error('Dashboard fetch error:', e);
    } finally {
      setLoading(false);
    }
  };

  const riskColor = (level) => {
    if (!level) return 'bg-gray-100 text-gray-600';
    if (level === 'HIGH') return 'bg-red-100 text-red-700';
    if (level === 'MEDIUM') return 'bg-yellow-100 text-yellow-700';
    return 'bg-green-100 text-green-700';
  };

  if (loading) return (
    <div className="flex items-center justify-center h-64 text-slate-500">Loading dashboard…</div>
  );

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-slate-800">Dashboard</h1>
        <p className="text-sm text-slate-500">Welcome back, {user?.username || user?.email}</p>
      </div>

      <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
        <StatCard label="Active Alerts" value={stats.alerts} icon="🔔" color="red" />
        {isAdmin ? (
          <>
            <StatCard label="Users" value={stats.users} icon="👥" color="blue" />
            <StatCard label="Bookings" value={stats.bookings} icon="📅" color="green" />
            <StatCard label="Zones" value={stats.zones} icon="🗺️" color="purple" />
          </>
        ) : (
          <>
            <StatCard label="My Devices" value={stats.devices} icon="📡" color="blue" />
            <StatCard label="Stored Items" value={stats.items} icon="📦" color="green" />
            <StatCard label="Zones" value={stats.zones} icon="🗺️" color="purple" />
          </>
        )}
      </div>

      <div className="bg-white rounded-xl shadow-sm p-5">
        <h2 className="font-semibold text-slate-700 mb-4">Recent Alerts</h2>
        {recentAlerts.length === 0 ? (
          <p className="text-sm text-slate-400">No recent alerts</p>
        ) : (
          <div className="space-y-2">
            {recentAlerts.map((alert, i) => (
              <div key={alert._id || i} className="flex items-center justify-between py-2 border-b border-gray-100 last:border-0">
                <div>
                  <div className="text-sm font-medium text-slate-700">{alert.type || 'Alert'}</div>
                  <div className="text-xs text-slate-400">{alert.zone || alert.location || 'Unknown location'}</div>
                </div>
                <div className="flex items-center gap-2">
                  <span className={`text-xs px-2 py-0.5 rounded-full font-medium ${riskColor(alert.riskLevel)}`}>
                    {alert.riskLevel || 'LOW'}
                  </span>
                  <span className="text-xs text-slate-400">
                    {alert.createdAt ? new Date(alert.createdAt).toLocaleDateString() : ''}
                  </span>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
