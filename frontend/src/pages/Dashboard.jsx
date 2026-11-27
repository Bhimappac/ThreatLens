import { useEffect, useState } from 'react'
import { BarChart, Bar, XAxis, YAxis, Tooltip, ResponsiveContainer, Cell } from 'recharts'
import { useSOCStore } from '../store/soc'
import ThreatScore from '../components/ThreatScore'
import MitreHeatmap from '../components/MitreHeatmap'
import LiveFeed from '../components/LiveFeed'
import AlertsTable from '../components/AlertsTable'
import IncidentPanel from '../components/IncidentPanel'

const SEV_COLORS = { CRITICAL: '#ef4444', HIGH: '#f97316', MEDIUM: '#f59e0b', LOW: '#6b7280' }

export default function Dashboard() {
  const { stats, alerts, fetchStats, fetchAlerts, fetchIncidents,
          runSampleAnalysis, startStream, clearData, wsConnected, connectWS } = useSOCStore()
  const [tab, setTab] = useState('alerts')
  const [loading, setLoading] = useState(false)
  const [pendingAlerts, setPendingAlerts] = useState([])

  useEffect(() => {
    connectWS()
    fetchStats()
    fetchAlerts()
    fetchIncidents()
  }, [])

  const handleSample = async () => {
    setLoading(true)
    await runSampleAnalysis()
    setLoading(false)
  }

  const handleStream = async () => {
    await startStream()
  }

  const handleClear = async () => {
    if (confirm('Clear all events and alerts?')) await clearData()
  }

  const chartData = stats ? Object.entries(stats.by_severity || {}).map(([k, v]) => ({
    name: k, count: v, fill: SEV_COLORS[k] || '#6b7280'
  })) : []

  return (
    <div className="flex flex-col h-screen overflow-hidden">
      {/* Header */}
      <header className="flex-shrink-0 border-b border-gray-800 px-4 py-3 flex items-center justify-between">
        <div className="flex items-center gap-3">
          <div className="w-7 h-7 bg-red-600 rounded-lg flex items-center justify-center">
            <svg className="w-4 h-4 text-white" fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 12a3 3 0 11-6 0 3 3 0 016 0z" />
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M2.458 12C3.732 7.943 7.523 5 12 5c4.478 0 8.268 2.943 9.542 7-1.274 4.057-5.064 7-9.542 7-4.477 0-8.268-2.943-9.542-7z" />
            </svg>
          </div>
          <span className="text-white font-semibold text-sm">WatchTower</span>
          <span className="text-gray-700 text-xs">·</span>
          <span className="text-gray-500 text-xs">SOC Monitoring Platform</span>
        </div>
        <div className="flex items-center gap-2">
          <div className={`flex items-center gap-1.5 text-xs ${wsConnected ? 'text-green-400' : 'text-gray-600'}`}>
            <div className={`w-1.5 h-1.5 rounded-full ${wsConnected ? 'bg-green-500 animate-pulse' : 'bg-gray-600'}`} />
            {wsConnected ? 'live' : 'offline'}
          </div>
          <button onClick={handleStream}
            className="text-xs border border-gray-700 text-gray-400 hover:text-white px-3 py-1.5 rounded-lg transition-colors">
            ▶ Stream
          </button>
          <button onClick={handleSample} disabled={loading}
            className="text-xs bg-red-600 hover:bg-red-500 disabled:opacity-50 text-white px-3 py-1.5 rounded-lg transition-colors">
            {loading ? 'Analyzing...' : 'Run Sample'}
          </button>
          <button onClick={handleClear}
            className="text-xs text-gray-600 hover:text-red-400 px-2 py-1.5 transition-colors">
            Clear
          </button>
        </div>
      </header>

      <div className="flex-1 flex overflow-hidden">
        {/* Left column */}
        <div className="flex flex-col w-72 flex-shrink-0 border-r border-gray-800 overflow-hidden">
          {/* Stats */}
          <div className="p-4 border-b border-gray-800 space-y-4">
            <div className="flex items-center gap-4">
              <ThreatScore score={stats?.threat_score || 0} />
              <div className="flex-1 space-y-2">
                <div className="flex justify-between text-xs">
                  <span className="text-gray-500">Events</span>
                  <span className="text-gray-300 font-mono">{stats?.total_events || 0}</span>
                </div>
                <div className="flex justify-between text-xs">
                  <span className="text-gray-500">Alerts</span>
                  <span className="text-gray-300 font-mono">{stats?.total_alerts || 0}</span>
                </div>
                <div className="flex justify-between text-xs">
                  <span className="text-red-500">Critical</span>
                  <span className="text-red-400 font-mono">{stats?.by_severity?.CRITICAL || 0}</span>
                </div>
                <div className="flex justify-between text-xs">
                  <span className="text-orange-500">High</span>
                  <span className="text-orange-400 font-mono">{stats?.by_severity?.HIGH || 0}</span>
                </div>
              </div>
            </div>

            {chartData.length > 0 && (
              <ResponsiveContainer width="100%" height={60}>
                <BarChart data={chartData} margin={{ top: 0, right: 0, bottom: 0, left: -20 }}>
                  <XAxis dataKey="name" tick={{ fill: '#6b7280', fontSize: 9 }} axisLine={false} tickLine={false} />
                  <YAxis tick={{ fill: '#6b7280', fontSize: 9 }} axisLine={false} tickLine={false} />
                  <Tooltip contentStyle={{ background: '#111827', border: '1px solid #374151', borderRadius: 8, fontSize: 11 }} />
                  <Bar dataKey="count" radius={[3, 3, 0, 0]}>
                    {chartData.map((entry, i) => <Cell key={i} fill={entry.fill} />)}
                  </Bar>
                </BarChart>
              </ResponsiveContainer>
            )}
          </div>

          {/* MITRE Heatmap */}
          <div className="p-4 border-b border-gray-800 overflow-y-auto">
            <MitreHeatmap tactics={stats?.tactics || []} />
          </div>
        </div>

        {/* Middle — alerts/incidents tabs */}
        <div className="flex-1 flex flex-col overflow-hidden">
          <div className="flex border-b border-gray-800 px-4">
            {['alerts', 'incidents'].map(t => (
              <button key={t} onClick={() => setTab(t)}
                className={`px-4 py-2 text-sm capitalize transition-colors border-b-2 -mb-px ${
                  tab === t
                    ? 'border-red-500 text-white'
                    : 'border-transparent text-gray-500 hover:text-gray-300'
                }`}>
                {t}
                {t === 'alerts' && stats?.total_alerts > 0 && (
                  <span className="ml-2 text-xs bg-red-900/50 text-red-400 px-1.5 py-0.5 rounded-full">
                    {stats.total_alerts}
                  </span>
                )}
              </button>
            ))}
          </div>
          <div className="flex-1 overflow-hidden">
            {tab === 'alerts' ? (
              <AlertsTable alerts={alerts}
                onCreateIncident={(ids) => {
                  setPendingAlerts(ids)
                  setTab('incidents')
                }} />
            ) : (
              <IncidentPanel createFromAlerts={pendingAlerts} />
            )}
          </div>
        </div>

        {/* Right — live feed */}
        <div className="w-80 flex-shrink-0 border-l border-gray-800 flex flex-col overflow-hidden">
          <LiveFeed />
        </div>
      </div>
    </div>
  )
}
