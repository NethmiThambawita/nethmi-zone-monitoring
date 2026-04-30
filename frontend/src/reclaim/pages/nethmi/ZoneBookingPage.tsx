// @ts-nocheck
import { useState, useEffect } from 'react';
import nethmiApi from '../../api/nethmiApi';

const RISK_COLORS = {
  CRITICAL: 'bg-red-100 text-red-700 border-red-300',
  HIGH: 'bg-orange-100 text-orange-700 border-orange-300',
  MEDIUM: 'bg-yellow-100 text-yellow-700 border-yellow-300',
  LOW: 'bg-green-100 text-green-700 border-green-300',
  UNKNOWN: 'bg-gray-100 text-gray-600 border-gray-200',
};

const STATUS_COLORS = {
  APPROVED: 'bg-green-100 text-green-700',
  PENDING: 'bg-yellow-100 text-yellow-700',
  REJECTED: 'bg-red-100 text-red-700',
  CANCELLED: 'bg-gray-100 text-gray-600',
};

export default function ZoneBookingPage({ user }) {
  const [zones, setZones] = useState([]);
  const [myBookings, setMyBookings] = useState([]);
  const [selectedZone, setSelectedZone] = useState(null);
  const [bookingDate, setBookingDate] = useState('');
  const [bookingHour, setBookingHour] = useState(9);
  const [bookingMinute, setBookingMinute] = useState(0);
  const [slotsToBook, setSlotsToBook] = useState(1);
  const [riskData, setRiskData] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => { loadZones(); loadMyBookings(); }, []);
  useEffect(() => {
    if (selectedZone && bookingDate) loadRiskForBooking();
  }, [selectedZone, bookingDate, bookingHour]);

  const loadZones = async () => {
    try {
      const res = await nethmiApi.get('/risk/zones');
      const zonesData = res.data || [];
      try {
        const riskRes = await nethmiApi.get('/ml-training/heatmap');
        if (riskRes.data.loaded && riskRes.data.locations) {
          const riskMap = new Map(riskRes.data.locations.map(l => [l.location, l]));
          setZones(zonesData.map(z => ({ ...z, ...(riskMap.get(z.name) || {}), riskLevel: riskMap.get(z.name)?.riskLevel || z.riskLevel || 'LOW' })));
        } else setZones(zonesData);
      } catch { setZones(zonesData); }
    } catch (e) { console.error(e); }
    setLoading(false);
  };

  const loadMyBookings = async () => {
    try {
      const res = await nethmiApi.get('/zone-bookings/my');
      setMyBookings(Array.isArray(res.data) ? res.data : []);
    } catch { setMyBookings([]); }
  };

  const loadRiskForBooking = async () => {
    try {
      const res = await nethmiApi.get(`/ml-training/zones/${selectedZone.zoneId}/risk`);
      setRiskData(res.data);
    } catch { setRiskData(null); }
  };

  const createBooking = async () => {
    if (!selectedZone || !bookingDate) return alert('Please select a zone and date');
    try {
      await nethmiApi.post('/zone-bookings', {
        zoneId: selectedZone.zoneId,
        slotsBooked: slotsToBook,
        bookingDate,
        timeSlot: { hour: bookingHour, minute: bookingMinute },
      });
      alert('Booking created! Waiting for admin approval.');
      setSelectedZone(null); setBookingDate(''); setSlotsToBook(1);
      loadZones(); loadMyBookings();
    } catch (e) { alert('Error: ' + (e.response?.data?.error || e.message)); }
  };

  const cancelBooking = async (id) => {
    if (!confirm('Cancel this booking?')) return;
    try {
      await nethmiApi.delete(`/zone-bookings/${id}`);
      loadMyBookings(); loadZones();
    } catch (e) { alert('Error: ' + (e.response?.data?.error || e.message)); }
  };

  if (loading) return <div className="flex items-center justify-center h-64 text-slate-500">Loading zones…</div>;

  return (
    <div className="space-y-6">
      <h1 className="text-2xl font-bold text-slate-800">Zone Slot Booking</h1>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Zone selection */}
        <div className="space-y-4">
          <h2 className="font-semibold text-slate-700">Available Zones</h2>
          <div className="space-y-3 max-h-96 overflow-y-auto pr-1">
            {zones.map(zone => {
              const rc = RISK_COLORS[zone.riskLevel] || RISK_COLORS.UNKNOWN;
              const isSelected = selectedZone?.zoneId === zone.zoneId;
              return (
                <div
                  key={zone.zoneId}
                  onClick={() => setSelectedZone(zone)}
                  className={`bg-white rounded-xl border-2 p-4 cursor-pointer transition-all ${
                    isSelected ? 'border-blue-500 shadow-md' : 'border-gray-200 hover:border-blue-300'
                  }`}
                >
                  <div className="flex items-center justify-between">
                    <div>
                      <div className="font-medium text-slate-800">{zone.name}</div>
                      <div className="text-xs text-slate-500 mt-0.5">
                        {zone.availableSlots ?? '?'} slots available
                      </div>
                    </div>
                    <span className={`text-xs px-2 py-1 rounded-full border font-medium ${rc}`}>
                      {zone.riskLevel || 'LOW'}
                    </span>
                  </div>
                  {zone.riskScore > 0 && (
                    <div className="mt-2">
                      <div className="text-xs text-slate-500 mb-1">Risk Score: {(zone.riskScore * 100).toFixed(0)}%</div>
                      <div className="h-1.5 bg-gray-200 rounded-full overflow-hidden">
                        <div className="h-full bg-blue-500 rounded-full" style={{ width: `${zone.riskScore * 100}%` }} />
                      </div>
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        </div>

        {/* Booking form */}
        <div className="bg-white rounded-xl border border-gray-200 p-5 space-y-4">
          <h2 className="font-semibold text-slate-700">Create Booking</h2>
          {selectedZone ? (
            <>
              <div className="bg-blue-50 rounded-lg p-3 text-sm text-blue-800">
                Selected: <strong>{selectedZone.name}</strong>
              </div>
              <div>
                <label className="text-xs font-medium text-slate-600 block mb-1">Date</label>
                <input type="date" value={bookingDate} onChange={e => setBookingDate(e.target.value)}
                  min={new Date().toISOString().split('T')[0]}
                  className="w-full border border-gray-300 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500" />
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="text-xs font-medium text-slate-600 block mb-1">Hour</label>
                  <select value={bookingHour} onChange={e => setBookingHour(Number(e.target.value))}
                    className="w-full border border-gray-300 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500">
                    {Array.from({ length: 14 }, (_, i) => i + 7).map(h => (
                      <option key={h} value={h}>{String(h).padStart(2, '0')}:00</option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="text-xs font-medium text-slate-600 block mb-1">Slots</label>
                  <input type="number" min={1} max={selectedZone.availableSlots || 10} value={slotsToBook}
                    onChange={e => setSlotsToBook(Number(e.target.value))}
                    className="w-full border border-gray-300 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500" />
                </div>
              </div>

              {riskData && (
                <div className={`rounded-lg p-3 text-sm border ${RISK_COLORS[riskData.riskLevel] || RISK_COLORS.UNKNOWN}`}>
                  <div className="font-medium mb-1">Risk at this time: {riskData.riskLevel}</div>
                  {riskData.confidence && <div className="text-xs opacity-80">Confidence: {(riskData.confidence * 100).toFixed(0)}%</div>}
                </div>
              )}

              <button onClick={createBooking}
                className="w-full bg-blue-600 hover:bg-blue-700 text-white font-medium py-2 rounded-lg text-sm transition-colors">
                Confirm Booking
              </button>
            </>
          ) : (
            <p className="text-sm text-slate-400">Select a zone from the list to create a booking.</p>
          )}
        </div>
      </div>

      {/* My bookings */}
      <div className="bg-white rounded-xl border border-gray-200 p-5">
        <h2 className="font-semibold text-slate-700 mb-4">My Bookings</h2>
        {myBookings.length === 0 ? (
          <p className="text-sm text-slate-400">No bookings yet.</p>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="text-left text-slate-500 text-xs border-b border-gray-100">
                  <th className="pb-2 pr-4">Zone</th>
                  <th className="pb-2 pr-4">Date</th>
                  <th className="pb-2 pr-4">Time</th>
                  <th className="pb-2 pr-4">Slots</th>
                  <th className="pb-2 pr-4">Status</th>
                  <th className="pb-2">Action</th>
                </tr>
              </thead>
              <tbody>
                {myBookings.map((b, i) => (
                  <tr key={b._id || i} className="border-b border-gray-50 last:border-0">
                    <td className="py-2 pr-4 font-medium text-slate-700">{b.zoneName || b.zoneId}</td>
                    <td className="py-2 pr-4 text-slate-500">{b.bookingDate ? new Date(b.bookingDate).toLocaleDateString() : '-'}</td>
                    <td className="py-2 pr-4 text-slate-500">{b.timeSlot ? `${String(b.timeSlot.hour).padStart(2,'0')}:${String(b.timeSlot.minute || 0).padStart(2,'0')}` : '-'}</td>
                    <td className="py-2 pr-4 text-slate-500">{b.slotsBooked || 1}</td>
                    <td className="py-2 pr-4">
                      <span className={`text-xs px-2 py-0.5 rounded-full font-medium ${STATUS_COLORS[b.status] || STATUS_COLORS.PENDING}`}>
                        {b.status || 'PENDING'}
                      </span>
                    </td>
                    <td className="py-2">
                      {b.status === 'PENDING' && (
                        <button onClick={() => cancelBooking(b._id)} className="text-xs text-red-500 hover:underline">Cancel</button>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
}
