// @ts-nocheck
import { useState, useEffect } from 'react';
import nethmiApi from '../../api/nethmiApi';

export default function StoredItemsPage({ user }) {
  const [items, setItems] = useState([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [showForm, setShowForm] = useState(false);
  const [form, setForm] = useState({ name: '', description: '', location: '', category: 'other' });

  useEffect(() => { loadItems(); }, []);

  const loadItems = async () => {
    try {
      const res = await nethmiApi.get('/stored-items');
      setItems(Array.isArray(res.data) ? res.data : []);
    } catch { setItems([]); }
    setLoading(false);
  };

  const addItem = async () => {
    if (!form.name) return alert('Item name is required');
    try {
      await nethmiApi.post('/stored-items', form);
      setForm({ name: '', description: '', location: '', category: 'other' });
      setShowForm(false);
      loadItems();
    } catch (e) { alert('Error: ' + (e.response?.data?.message || e.message)); }
  };

  const claimItem = async (id) => {
    try {
      await nethmiApi.patch(`/stored-items/${id}/restore`);
      loadItems();
    } catch (e) { alert('Error: ' + (e.response?.data?.message || e.message)); }
  };

  const filtered = items.filter(item =>
    !search || item.name?.toLowerCase().includes(search.toLowerCase()) ||
    item.description?.toLowerCase().includes(search.toLowerCase()) ||
    item.location?.toLowerCase().includes(search.toLowerCase())
  );

  if (loading) return <div className="flex items-center justify-center h-64 text-slate-500">Loading items…</div>;

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <h1 className="text-2xl font-bold text-slate-800">Lost & Found Items</h1>
        <button onClick={() => setShowForm(!showForm)}
          className="bg-blue-600 hover:bg-blue-700 text-white text-sm px-4 py-2 rounded-lg transition-colors">
          + Report Item
        </button>
      </div>

      {showForm && (
        <div className="bg-white rounded-xl border border-gray-200 p-5 space-y-3">
          <h2 className="font-semibold text-slate-700">Report Found Item</h2>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
            <input placeholder="Item name *" value={form.name} onChange={e => setForm(p => ({ ...p, name: e.target.value }))}
              className="border border-gray-300 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500" />
            <select value={form.category} onChange={e => setForm(p => ({ ...p, category: e.target.value }))}
              className="border border-gray-300 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500">
              {['electronics','clothing','bag','documents','keys','wallet','other'].map(c => <option key={c} value={c}>{c}</option>)}
            </select>
            <input placeholder="Found location" value={form.location} onChange={e => setForm(p => ({ ...p, location: e.target.value }))}
              className="border border-gray-300 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500" />
            <input placeholder="Description" value={form.description} onChange={e => setForm(p => ({ ...p, description: e.target.value }))}
              className="border border-gray-300 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500" />
          </div>
          <div className="flex gap-2">
            <button onClick={addItem} className="bg-blue-600 hover:bg-blue-700 text-white text-sm px-4 py-2 rounded-lg transition-colors">Submit</button>
            <button onClick={() => setShowForm(false)} className="text-sm text-slate-500 hover:text-slate-700 px-4 py-2">Cancel</button>
          </div>
        </div>
      )}

      <div>
        <input placeholder="Search items…" value={search} onChange={e => setSearch(e.target.value)}
          className="w-full max-w-sm border border-gray-300 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500" />
      </div>

      {filtered.length === 0 ? (
        <div className="bg-white rounded-xl border border-gray-200 p-8 text-center text-slate-400 text-sm">
          {search ? 'No items match your search.' : 'No stored items found.'}
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
          {filtered.map((item, i) => (
            <div key={item._id || i} className="bg-white rounded-xl border border-gray-200 p-4">
              <div className="flex items-start justify-between mb-2">
                <div>
                  <div className="font-medium text-slate-700">{item.name}</div>
                  <div className="text-xs text-slate-400 capitalize">{item.category || 'other'}</div>
                </div>
                <span className={`text-xs px-2 py-0.5 rounded-full font-medium ${item.status === 'claimed' ? 'bg-green-100 text-green-700' : 'bg-blue-100 text-blue-700'}`}>
                  {item.status || 'unclaimed'}
                </span>
              </div>
              {item.description && <p className="text-xs text-slate-500 mb-2">{item.description}</p>}
              {item.location && <div className="text-xs text-slate-400">📍 {item.location}</div>}
              {item.createdAt && <div className="text-xs text-slate-400 mt-1">{new Date(item.createdAt).toLocaleDateString()}</div>}
              {item.status !== 'claimed' && (
                <button onClick={() => claimItem(item._id)}
                  className="mt-3 w-full text-xs bg-green-50 hover:bg-green-100 text-green-700 py-1.5 rounded-lg transition-colors">
                  Mark as Claimed
                </button>
              )}
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
