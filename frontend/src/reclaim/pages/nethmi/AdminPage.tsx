// @ts-nocheck
import { useState, useEffect } from 'react';
import nethmiApi from '../../api/nethmiApi';

type AdminTab = 'users' | 'zones' | 'bookings';

export default function AdminPage({ user }) {
  const [tab, setTab] = useState<AdminTab>('users');
  const [users, setUsers] = useState([]);
  const [zones, setZones] = useState([]);
  const [bookings, setBookings] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => { loadAll(); }, []);

  const loadAll = async () => {
    setLoading(true);
    const [uRes, zRes, bRes] = await Promise.all([
      nethmiApi.get('/auth/users').catch(() => ({ data: [] })),
      nethmiApi.get('/risk/zones').catch(() => ({ data: [] })),
      nethmiApi.get('/zone-bookings').catch(() => ({ data: [] })),
    ]);
    setUsers(Array.isArray(uRes.data) ? uRes.data : []);
    setZones(Array.isArray(zRes.data) ? zRes.data : []);
    setBookings(Array.isArray(bRes.data) ? bRes.data : []);
    setLoading(false);
  };

  const updateBookingStatus = async (id, status) => {
    try {
      await nethmiApi.put(`/zone-bookings/${id}`, { status });
      loadAll();
    } catch (e) { alert('Error: ' + (e.response?.data?.message || e.message)); }
  };

  const TABS: { key: AdminTab; label: string; count: number }[] = [
    { key: 'users', label: 'Users', count: users.length },
    { key: 'zones', label: 'Zones', count: zones.length },
    { key: 'bookings', label: 'Bookings', count: bookings.filter(b => b.status === 'PENDING').length },
  ];

  if (loading) return <div className="flex items-center justify-center h-64 text-slate-500">Loading admin data…</div>;

  return (
    <div className="space-y-6">
      <h1 className="text-2xl font-bold text-slate-800">Admin Panel</h1>

      <div className="flex gap-2 border-b border-gray-200">
        {TABS.map(t => (
          <button key={t.key} onClick={() => setTab(t.key)}
            className={`px-4 py-2 text-sm font-medium border-b-2 transition-colors ${
              tab === t.key ? 'border-blue-600 text-blue-600' : 'border-transparent text-slate-500 hover:text-slate-700'
            }`}>
            {t.label}
            {t.count > 0 && (
              <span className={`ml-2 text-xs px-1.5 py-0.5 rounded-full ${
                t.key === 'bookings' && t.count > 0 ? 'bg-yellow-100 text-yellow-700' : 'bg-gray-100 text-gray-600'
              }`}>{t.count}</span>
            )}
          </button>
        ))}
      </div>

      {tab === 'users' && (
        <div className="bg-white rounded-xl border border-gray-200 overflow-hidden">
          <table className="w-full text-sm">
            <thead className="bg-gray-50">
              <tr>
                {['Username','Email','Role','Joined'].map(h => (
                  <th key={h} className="text-left text-xs font-medium text-slate-500 px-4 py-3">{h}</th>
                ))}
              </tr>
            </thead>
            <tbody>
              {users.map((u, i) => (
                <tr key={u._id || i} className="border-t border-gray-100">
                  <td className="px-4 py-3 font-medium text-slate-700">{u.username}</td>
                  <td className="px-4 py-3 text-slate-500">{u.email}</td>
                  <td className="px-4 py-3">
                    <span className={`text-xs px-2 py-0.5 rounded-full ${u.role === 'admin' ? 'bg-purple-100 text-purple-700' : 'bg-gray-100 text-gray-600'}`}>
                      {u.role || 'user'}
                    </span>
                  </td>
                  <td className="px-4 py-3 text-slate-400 text-xs">{u.createdAt ? new Date(u.createdAt).toLocaleDateString() : '-'}</td>
                </tr>
              ))}
            </tbody>
          </table>
          {users.length === 0 && <p className="p-6 text-center text-sm text-slate-400">No users found.</p>}
        </div>
      )}

      {tab === 'zones' && (
        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
          {zones.map((z, i) => (
            <div key={z._id || i} className="bg-white rounded-xl border border-gray-200 p-4">
              <div className="font-medium text-slate-700">{z.name}</div>
              <div className="text-xs text-slate-400 mt-1">Capacity: {z.totalSlots || z.capacity || '?'} slots</div>
              {z.riskLevel && (
                <span className={`mt-2 inline-block text-xs px-2 py-0.5 rounded-full ${
                  z.riskLevel === 'HIGH' ? 'bg-red-100 text-red-700' :
                  z.riskLevel === 'MEDIUM' ? 'bg-yellow-100 text-yellow-700' :
                  'bg-green-100 text-green-700'
                }`}>{z.riskLevel}</span>
              )}
            </div>
          ))}
          {zones.length === 0 && <p className="col-span-3 text-center text-sm text-slate-400">No zones found.</p>}
        </div>
      )}

      {tab === 'bookings' && (
        <div className="bg-white rounded-xl border border-gray-200 overflow-hidden">
          <table className="w-full text-sm">
            <thead className="bg-gray-50">
              <tr>
                {['Zone','User','Date','Slots','Status','Actions'].map(h => (
                  <th key={h} className="text-left text-xs font-medium text-slate-500 px-4 py-3">{h}</th>
                ))}
              </tr>
            </thead>
            <tbody>
              {bookings.map((b, i) => (
                <tr key={b._id || i} className="border-t border-gray-100">
                  <td className="px-4 py-3 font-medium text-slate-700">{b.zoneName || b.zoneId}</td>
                  <td className="px-4 py-3 text-slate-500">{b.userEmail || b.userId}</td>
                  <td className="px-4 py-3 text-slate-500">{b.bookingDate ? new Date(b.bookingDate).toLocaleDateString() : '-'}</td>
                  <td className="px-4 py-3 text-slate-500">{b.slotsBooked || 1}</td>
                  <td className="px-4 py-3">
                    <span className={`text-xs px-2 py-0.5 rounded-full font-medium ${
                      b.status === 'APPROVED' ? 'bg-green-100 text-green-700' :
                      b.status === 'REJECTED' ? 'bg-red-100 text-red-700' :
                      b.status === 'CANCELLED' ? 'bg-gray-100 text-gray-600' :
                      'bg-yellow-100 text-yellow-700'
                    }`}>{b.status || 'PENDING'}</span>
                  </td>
                  <td className="px-4 py-3">
                    {b.status === 'PENDING' && (
                      <div className="flex gap-2">
                        <button onClick={() => updateBookingStatus(b._id, 'APPROVED')}
                          className="text-xs text-green-600 hover:underline">Approve</button>
                        <button onClick={() => updateBookingStatus(b._id, 'REJECTED')}
                          className="text-xs text-red-500 hover:underline">Reject</button>
                      </div>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
          {bookings.length === 0 && <p className="p-6 text-center text-sm text-slate-400">No bookings found.</p>}
        </div>
      )}
    </div>
  );
}
