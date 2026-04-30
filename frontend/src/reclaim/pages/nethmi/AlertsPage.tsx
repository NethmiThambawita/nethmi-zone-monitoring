// @ts-nocheck
import { useState, useEffect } from 'react';
import nethmiApi from '../../api/nethmiApi';

const LEVEL_COLORS = {
  HIGH:   'bg-red-100 text-red-700',
  MEDIUM: 'bg-yellow-100 text-yellow-700',
  LOW:    'bg-green-100 text-green-700',
};

export default function AlertsPage() {
  const [alerts, setAlerts] = useState([]);
  const [loading, setLoading] = useState(true);
  const [filter, setFilter] = useState('ALL');

  useEffect(() => { loadAlerts(); }, []);

  const loadAlerts = async () => {
    try {
      const res = await nethmiApi.get('/alerts');
      setAlerts(Array.isArray(res.data) ? res.data : []);
    } catch { setAlerts([]); }
    setLoading(false);
  };

  const resolveAlert = async (id) => {
    try {
      await nethmiApi.put(`/alerts/${id}`, { status: 'RESOLVED' });
      loadAlerts();
    } catch (e) { alert('Error: ' + (e.response?.data?.message || e.message)); }
  };

  const deleteAlert = async (id) => {
    if (!confirm('Delete this alert?')) return;
    try {
      await nethmiApi.delete(`/alerts/${id}`);
      loadAlerts();
    } catch (e) { alert('Error: ' + (e.response?.data?.message || e.message)); }
  };

  const filtered = filter === 'ALL' ? alerts : alerts.filter(a => a.riskLevel === filter || a.status === filter);

  if (loading) return <div className="flex items-center justify-center h-64 text-slate-500">Loading alerts…</div>;

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <h1 className="text-2xl font-bold text-slate-800">Alerts</h1>
        <button onClick={loadAlerts} className="text-sm text-blue-600 hover:underline">Refresh</button>
      </div>

      <div className="flex gap-2 flex-wrap">
        {['ALL', 'HIGH', 'MEDIUM', 'LOW', 'RESOLVED'].map(f => (
          <button key={f} onClick={() => setFilter(f)}
            className={`text-xs px-3 py-1.5 rounded-full border transition-colors ${
              filter === f ? 'bg-blue-600 text-white border-blue-600' : 'border-gray-300 text-slate-600 hover:border-blue-400'
            }`}>
            {f}
          </button>
        ))}
      </div>

      {filtered.length === 0 ? (
        <div className="bg-white rounded-xl border border-gray-200 p-8 text-center text-slate-400 text-sm">
          No alerts found.
        </div>
      ) : (
        <div className="space-y-3">
          {filtered.map((alert, i) => (
            <div key={alert._id || i} className="bg-white rounded-xl border border-gray-200 p-4 flex items-start gap-4">
              <div className="flex-1">
                <div className="flex items-center gap-2 mb-1">
                  <span className="font-medium text-slate-700 text-sm">{alert.type || 'Alert'}</span>
                  <span className={`text-xs px-2 py-0.5 rounded-full font-medium ${LEVEL_COLORS[alert.riskLevel] || 'bg-gray-100 text-gray-600'}`}>
                    {alert.riskLevel || 'LOW'}
                  </span>
                  {alert.status === 'RESOLVED' && (
                    <span className="text-xs px-2 py-0.5 rounded-full bg-slate-100 text-slate-500">Resolved</span>
                  )}
                </div>
                <div className="text-xs text-slate-500">
                  {alert.zone || alert.location || 'Unknown location'}
                  {alert.device && ` · Device: ${alert.device}`}
                  {alert.createdAt && ` · ${new Date(alert.createdAt).toLocaleString()}`}
                </div>
                {alert.message && <div className="text-xs text-slate-600 mt-1">{alert.message}</div>}
              </div>
              <div className="flex items-center gap-2 flex-shrink-0">
                {alert.status !== 'RESOLVED' && (
                  <button onClick={() => resolveAlert(alert._id)}
                    className="text-xs text-green-600 hover:underline">Resolve</button>
                )}
                <button onClick={() => deleteAlert(alert._id)}
                  className="text-xs text-red-400 hover:text-red-600">Delete</button>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
