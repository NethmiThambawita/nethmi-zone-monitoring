// @ts-nocheck
import { useState, useEffect } from 'react';
import nethmiApi from '../../api/nethmiApi';

const RISK_BADGE = {
  CRITICAL: 'bg-red-100 text-red-700',
  HIGH: 'bg-orange-100 text-orange-700',
  MEDIUM: 'bg-yellow-100 text-yellow-700',
  LOW: 'bg-green-100 text-green-700',
};

const RISK_BAR = {
  CRITICAL: 'bg-red-500',
  HIGH: 'bg-orange-400',
  MEDIUM: 'bg-yellow-400',
  LOW: 'bg-green-400',
};

export default function RiskDashboardPage() {
  const [zones, setZones] = useState([]);
  const [heatmapData, setHeatmapData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [lastUpdated, setLastUpdated] = useState(null);

  useEffect(() => { loadRiskData(); }, []);

  const loadRiskData = async () => {
    setLoading(true);
    try {
      const [zonesRes, heatmapRes] = await Promise.all([
        nethmiApi.get('/risk/zones').catch(() => ({ data: [] })),
        nethmiApi.get('/ml-training/heatmap').catch(() => ({ data: {} })),
      ]);
      const zonesData = Array.isArray(zonesRes.data) ? zonesRes.data : [];
      const heatmap = heatmapRes.data;
      setHeatmapData(heatmap);

      if (heatmap.loaded && heatmap.locations) {
        const riskMap = new Map(heatmap.locations.map(l => [l.location, l]));
        setZones(zonesData.map(z => ({
          ...z,
          riskLevel: riskMap.get(z.name)?.riskLevel || z.riskLevel || 'LOW',
          riskScore: riskMap.get(z.name)?.riskScore || 0,
          confidence: riskMap.get(z.name)?.confidence || 0,
        })));
      } else {
        setZones(zonesData);
      }
      setLastUpdated(new Date());
    } catch (e) { console.error(e); }
    setLoading(false);
  };

  const summary = zones.reduce((acc, z) => {
    const lvl = z.riskLevel || 'LOW';
    acc[lvl] = (acc[lvl] || 0) + 1;
    return acc;
  }, {});

  if (loading) return <div className="flex items-center justify-center h-64 text-slate-500">Loading risk data…</div>;

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <h1 className="text-2xl font-bold text-slate-800">Risk Dashboard</h1>
        <div className="flex items-center gap-3">
          {lastUpdated && <span className="text-xs text-slate-400">Updated {lastUpdated.toLocaleTimeString()}</span>}
          <button onClick={loadRiskData} className="text-sm text-blue-600 hover:underline">Refresh</button>
        </div>
      </div>

      {/* Summary cards */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
        {[['CRITICAL','🔴'], ['HIGH','🟠'], ['MEDIUM','🟡'], ['LOW','🟢']].map(([lvl, icon]) => (
          <div key={lvl} className={`rounded-xl p-4 text-center ${RISK_BADGE[lvl]} border border-current border-opacity-20`}>
            <div className="text-2xl mb-1">{icon}</div>
            <div className="text-2xl font-bold">{summary[lvl] || 0}</div>
            <div className="text-xs font-medium mt-0.5">{lvl}</div>
          </div>
        ))}
      </div>

      {/* Zone risk table */}
      <div className="bg-white rounded-xl border border-gray-200 p-5">
        <h2 className="font-semibold text-slate-700 mb-4">Zone Risk Levels</h2>
        {zones.length === 0 ? (
          <p className="text-sm text-slate-400">No zone data available.</p>
        ) : (
          <div className="space-y-3">
            {[...zones].sort((a, b) => (b.riskScore || 0) - (a.riskScore || 0)).map((zone, i) => (
              <div key={zone.zoneId || zone._id || i} className="flex items-center gap-4">
                <div className="w-40 text-sm font-medium text-slate-700 truncate">{zone.name}</div>
                <div className="flex-1">
                  <div className="h-2 bg-gray-100 rounded-full overflow-hidden">
                    <div
                      className={`h-full rounded-full transition-all ${RISK_BAR[zone.riskLevel] || 'bg-gray-300'}`}
                      style={{ width: `${Math.max((zone.riskScore || 0) * 100, zone.riskLevel === 'CRITICAL' ? 90 : zone.riskLevel === 'HIGH' ? 70 : zone.riskLevel === 'MEDIUM' ? 45 : 20)}%` }}
                    />
                  </div>
                </div>
                <div className="w-20 text-right">
                  <span className={`text-xs px-2 py-0.5 rounded-full font-medium ${RISK_BADGE[zone.riskLevel] || 'bg-gray-100 text-gray-600'}`}>
                    {zone.riskLevel || 'LOW'}
                  </span>
                </div>
                {zone.confidence > 0 && (
                  <div className="w-24 text-right text-xs text-slate-400">
                    {(zone.confidence * 100).toFixed(0)}% conf.
                  </div>
                )}
              </div>
            ))}
          </div>
        )}
      </div>

      {/* ML model info */}
      {heatmapData?.modelInfo && (
        <div className="bg-white rounded-xl border border-gray-200 p-5">
          <h2 className="font-semibold text-slate-700 mb-3">ML Model Info</h2>
          <div className="grid grid-cols-2 md:grid-cols-4 gap-4 text-sm">
            {Object.entries(heatmapData.modelInfo).map(([k, v]) => (
              <div key={k}>
                <div className="text-xs text-slate-400 capitalize">{k.replace(/_/g, ' ')}</div>
                <div className="font-medium text-slate-700">{String(v)}</div>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
