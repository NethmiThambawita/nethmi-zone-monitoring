// @ts-nocheck
import { useState, useEffect, useRef } from 'react';
import nethmiApi from '../../api/nethmiApi';

export default function DeviceMonitoringPage() {
  const [devices, setDevices] = useState([]);
  const [selectedDevice, setSelectedDevice] = useState(null);
  const [pings, setPings] = useState([]);
  const [loading, setLoading] = useState(true);
  const [addingDevice, setAddingDevice] = useState(false);
  const [newDevice, setNewDevice] = useState({ name: '', deviceType: 'laptop', ownerPhone: '' });

  useEffect(() => { loadDevices(); }, []);
  useEffect(() => { if (selectedDevice) loadPings(selectedDevice._id); }, [selectedDevice]);

  const loadDevices = async () => {
    try {
      const res = await nethmiApi.get('/devices');
      setDevices(Array.isArray(res.data) ? res.data : []);
    } catch { setDevices([]); }
    setLoading(false);
  };

  const loadPings = async (deviceId) => {
    try {
      const res = await nethmiApi.get(`/devices/${deviceId}/pings?limit=20`);
      setPings(Array.isArray(res.data) ? res.data : []);
    } catch { setPings([]); }
  };

  const addDevice = async () => {
    if (!newDevice.name) return alert('Device name is required');
    try {
      await nethmiApi.post('/devices', newDevice);
      setNewDevice({ name: '', deviceType: 'laptop', ownerPhone: '' });
      setAddingDevice(false);
      loadDevices();
    } catch (e) { alert('Error: ' + (e.response?.data?.message || e.message)); }
  };

  const deleteDevice = async (id) => {
    if (!confirm('Delete this device?')) return;
    try {
      await nethmiApi.delete(`/devices/${id}`);
      if (selectedDevice?._id === id) { setSelectedDevice(null); setPings([]); }
      loadDevices();
    } catch (e) { alert('Error: ' + (e.response?.data?.message || e.message)); }
  };

  const statusBadge = (device) => {
    const lastSeen = device.lastSeen ? new Date(device.lastSeen) : null;
    const isOnline = lastSeen && (Date.now() - lastSeen.getTime()) < 5 * 60 * 1000;
    return isOnline
      ? <span className="text-xs px-2 py-0.5 rounded-full bg-green-100 text-green-700">Online</span>
      : <span className="text-xs px-2 py-0.5 rounded-full bg-gray-100 text-gray-500">Offline</span>;
  };

  if (loading) return <div className="flex items-center justify-center h-64 text-slate-500">Loading devices…</div>;

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <h1 className="text-2xl font-bold text-slate-800">Device Monitoring</h1>
        <button onClick={() => setAddingDevice(!addingDevice)}
          className="bg-blue-600 hover:bg-blue-700 text-white text-sm px-4 py-2 rounded-lg transition-colors">
          + Add Device
        </button>
      </div>

      {addingDevice && (
        <div className="bg-white rounded-xl border border-gray-200 p-5 space-y-3">
          <h2 className="font-semibold text-slate-700">Register New Device</h2>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
            <input placeholder="Device name" value={newDevice.name} onChange={e => setNewDevice(p => ({ ...p, name: e.target.value }))}
              className="border border-gray-300 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500" />
            <select value={newDevice.deviceType} onChange={e => setNewDevice(p => ({ ...p, deviceType: e.target.value }))}
              className="border border-gray-300 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500">
              {['laptop','phone','tablet','bag','other'].map(t => <option key={t} value={t}>{t}</option>)}
            </select>
            <input placeholder="Owner phone (optional)" value={newDevice.ownerPhone} onChange={e => setNewDevice(p => ({ ...p, ownerPhone: e.target.value }))}
              className="border border-gray-300 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500" />
          </div>
          <div className="flex gap-2">
            <button onClick={addDevice} className="bg-blue-600 hover:bg-blue-700 text-white text-sm px-4 py-2 rounded-lg transition-colors">Save</button>
            <button onClick={() => setAddingDevice(false)} className="text-sm text-slate-500 hover:text-slate-700 px-4 py-2">Cancel</button>
          </div>
        </div>
      )}

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Device list */}
        <div className="bg-white rounded-xl border border-gray-200 p-5">
          <h2 className="font-semibold text-slate-700 mb-3">Your Devices ({devices.length})</h2>
          {devices.length === 0 ? (
            <p className="text-sm text-slate-400">No devices registered yet.</p>
          ) : (
            <div className="space-y-2 max-h-96 overflow-y-auto">
              {devices.map(d => (
                <div key={d._id}
                  onClick={() => setSelectedDevice(d)}
                  className={`flex items-center justify-between p-3 rounded-lg border cursor-pointer transition-all ${
                    selectedDevice?._id === d._id ? 'border-blue-500 bg-blue-50' : 'border-gray-100 hover:border-blue-200 hover:bg-gray-50'
                  }`}
                >
                  <div>
                    <div className="font-medium text-sm text-slate-700">{d.name}</div>
                    <div className="text-xs text-slate-400">{d.deviceType} · {d.macAddress?.slice(0, 8) || 'no MAC'}</div>
                  </div>
                  <div className="flex items-center gap-2">
                    {statusBadge(d)}
                    <button onClick={e => { e.stopPropagation(); deleteDevice(d._id); }}
                      className="text-xs text-red-400 hover:text-red-600">✕</button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>

        {/* Device detail / ping history */}
        <div className="bg-white rounded-xl border border-gray-200 p-5">
          {selectedDevice ? (
            <>
              <h2 className="font-semibold text-slate-700 mb-1">{selectedDevice.name}</h2>
              <div className="text-xs text-slate-400 mb-3">
                MAC: {selectedDevice.macAddress} · Type: {selectedDevice.deviceType}
                {selectedDevice.lastSeen && ` · Last seen: ${new Date(selectedDevice.lastSeen).toLocaleString()}`}
              </div>
              <h3 className="text-sm font-medium text-slate-600 mb-2">Recent Pings</h3>
              {pings.length === 0 ? (
                <p className="text-sm text-slate-400">No ping history.</p>
              ) : (
                <div className="space-y-1.5 max-h-72 overflow-y-auto">
                  {pings.map((p, i) => (
                    <div key={p._id || i} className="flex items-center justify-between text-xs py-1.5 border-b border-gray-50 last:border-0">
                      <div className="text-slate-600">{p.zone || p.location || 'Unknown zone'}</div>
                      <div className="flex items-center gap-2">
                        {p.anomalyScore >= 0.5 && (
                          <span className="text-xs px-1.5 py-0.5 rounded bg-red-100 text-red-600">Anomaly</span>
                        )}
                        <span className="text-slate-400">{p.timestamp ? new Date(p.timestamp).toLocaleTimeString() : ''}</span>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </>
          ) : (
            <p className="text-sm text-slate-400">Select a device to see its ping history.</p>
          )}
        </div>
      </div>
    </div>
  );
}
