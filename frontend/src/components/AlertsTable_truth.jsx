import { useState } from 'react'
import { useSOCStore, api } from '../store/soc'
import SeverityBadge from './SeverityBadge'

export default function AlertsTable({ alerts = [], onCreateIncident }) {
  const { fetchAlerts, fetchStats } = useSOCStore()
  const [expanded, setExpanded] = useState(null)
  const [selected, setSelected] = useState([])
  const [classifying, setClassifying] = useState(null)
  const [lastResult, setLastResult] = useState(null)

  const toggle = (id) => setExpanded(e => e === id ? null : id)
  const toggleSelect = (id) => setSelected(s =>
    s.includes(id) ? s.filter(x => x !== id) : [...s, id]
  )

  const classify = async (alertId, value, e) => {
    e.stopPropagation()
    setClassifying(alertId)
    try {
      const { data } = await api.patch(`/alerts/${alertId}/classify`, { classification: value })
      setLastResult({ alertId, is_correct: data.is_correct, ground_truth: data.ground_truth, explanation: data.explanation })
      await fetchAlerts()
      await fetchStats()
    } finally {
      setClassifying(null)
    }
  }

  const verdictBadge = (alert) => {
    if (!alert.classification) return null
    const isTP = alert.classification === 'TP'
    const correct = alert.classification_correct
    if (correct === null || correct === undefined || correct === '') {
      return <span className={`text-xs px-2 py-0.5 rounded-full border ${isTP
        ? 'bg-green-900/30 text-green-400 border-green-800'
        : 'bg-gray-800 text-gray-500 border-gray-700'}`}>
        {isTP ? '✓ TP' : '✗ FP'}
      </span>
    }
    return <span className={`text-xs px-2 py-0.5 rounded-full border font-medium ${correct
      ? 'bg-green-900/30 text-green-400 border-green-800'
      : 'bg-red-900/30 text-red-400 border-red-800'}`}>
      {correct ? '✅ Correct' : '❌ Wrong'}
    </span>
  }

  return (
    <div className="flex flex-col h-full">
      {selected.length > 0 && (
        <div className="px-4 py-2 bg-violet-900/30 border-b border-violet-800 flex items-center justify-between">
          <span className="text-xs text-violet-300">{selected.length} selected</span>
          <button onClick={() => { onCreateIncident(selected); setSelected([]) }}
            className="text-xs bg-violet-600 hover:bg-violet-500 text-white px-3 py-1 rounded-lg transition-colors">
            Create incident
          </button>
        </div>
      )}

      <div className="flex-1 overflow-y-auto">
        {alerts.length === 0 ? (
          <p className="text-gray-600 text-center py-12 text-sm">No alerts — run sample analysis</p>
        ) : (
          <table className="w-full text-sm">
            <thead className="sticky top-0 bg-gray-950 border-b border-gray-800">
              <tr>
                <th className="w-8 px-3 py-2"></th>
                <th className="text-left px-3 py-2 text-xs text-gray-500 font-medium">Time</th>
                <th className="text-left px-3 py-2 text-xs text-gray-500 font-medium">Severity</th>
                <th className="text-left px-3 py-2 text-xs text-gray-500 font-medium">Rule</th>
                <th className="text-left px-3 py-2 text-xs text-gray-500 font-medium">MITRE</th>
                <th className="text-left px-3 py-2 text-xs text-gray-500 font-medium">Verdict</th>
              </tr>
            </thead>
            <tbody>
              {alerts.map(alert => (
                <>
                  <tr key={alert.id}
                    className={`border-b border-gray-900 hover:bg-gray-900/50 cursor-pointer transition-opacity ${
                      alert.classification === 'FP' ? 'opacity-40' : ''}`}
                    onClick={() => toggle(alert.id)}>
                    <td className="px-3 py-2" onClick={e => e.stopPropagation()}>
                      <input type="checkbox" checked={selected.includes(alert.id)}
                        onChange={() => toggleSelect(alert.id)}
                        className="accent-violet-500"
                        disabled={alert.classification === 'FP'} />
                    </td>
                    <td className="px-3 py-2 text-xs text-gray-500 font-mono whitespace-nowrap">
                      {new Date(alert.created_at || alert.timestamp).toLocaleTimeString()}
                    </td>
                    <td className="px-3 py-2"><SeverityBadge severity={alert.severity} /></td>
                    <td className="px-3 py-2 text-gray-300 font-medium">{alert.rule_name}</td>
                    <td className="px-3 py-2">
                      <span className="text-xs font-mono text-purple-400">{alert.mitre_technique}</span>
                    </td>
                    <td className="px-3 py-2" onClick={e => e.stopPropagation()}>
                      {alert.classification ? verdictBadge(alert) : (
                        <div className="flex gap-1">
                          <button onClick={e => classify(alert.id, 'TP', e)}
                            disabled={classifying === alert.id}
                            className="text-xs px-2 py-0.5 rounded border border-green-900 text-green-600 hover:bg-green-900/30 hover:text-green-400 transition-colors disabled:opacity-50">
                            ✓ TP
                          </button>
                          <button onClick={e => classify(alert.id, 'FP', e)}
                            disabled={classifying === alert.id}
                            className="text-xs px-2 py-0.5 rounded border border-gray-800 text-gray-600 hover:bg-gray-800 hover:text-gray-400 transition-colors disabled:opacity-50">
                            ✗ FP
                          </button>
                        </div>
                      )}
                    </td>
                  </tr>

                  {expanded === alert.id && (
                    <tr key={`${alert.id}-exp`} className="bg-gray-900/30">
                      <td colSpan={6} className="px-4 py-3">
                        <p className="text-sm text-gray-300 mb-2">{alert.description}</p>
                        <div className="flex gap-4 text-xs text-gray-500 mb-2">
                          <span>Tactic: <span className="text-gray-300">{alert.mitre_tactic}</span></span>
                          {alert.user && <span>User: <span className="text-gray-300 font-mono">{alert.user}</span></span>}
                          {alert.source_ip && <span>IP: <span className="text-gray-300 font-mono">{alert.source_ip}</span></span>}
                        </div>
                        {alert.raw_line && (
                          <div className="bg-gray-900 rounded p-2 font-mono text-xs text-gray-400 overflow-x-auto mb-3">
                            {alert.raw_line}
                          </div>
                        )}

                        {/* Show explanation after wrong classification */}
                        {alert.classification && alert.classification_correct === 0 && alert.explanation && (
                          <div className="bg-red-900/20 border border-red-900/50 rounded-lg p-3 mb-3">
                            <p className="text-xs text-red-400 font-medium mb-1">❌ Incorrect — here's why:</p>
                            <p className="text-xs text-red-300/80">{alert.explanation}</p>
                          </div>
                        )}
                        {alert.classification && alert.classification_correct === 1 && (
                          <div className="bg-green-900/20 border border-green-900/50 rounded-lg p-3 mb-3">
                            <p className="text-xs text-green-400 font-medium">✅ Correct classification</p>
                          </div>
                        )}

                        {alert.classification === 'TP' && alert.classification_correct !== 0 && (
                          <button onClick={() => { onCreateIncident([alert.id]); setExpanded(null) }}
                            className="text-xs bg-violet-600 hover:bg-violet-500 text-white px-3 py-1.5 rounded-lg transition-colors">
                            + Create incident from this alert
                          </button>
                        )}
                        {!alert.classification && (
                          <p className="text-xs text-gray-600">Classify this alert to see if you got it right</p>
                        )}
                      </td>
                    </tr>
                  )}
                </>
              ))}
            </tbody>
          </table>
        )}
      </div>
    </div>
  )
}
