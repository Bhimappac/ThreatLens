import { useState } from 'react'
import { useSOCStore } from '../store/soc'
import SeverityBadge from './SeverityBadge'

const statusColor = {
  open:        'text-red-400 bg-red-900/30 border-red-800',
  investigating: 'text-amber-400 bg-amber-900/30 border-amber-800',
  resolved:    'text-green-400 bg-green-900/30 border-green-800',
  closed:      'text-gray-400 bg-gray-800 border-gray-700',
}

export default function IncidentPanel({ createFromAlerts = [] }) {
  const { incidents, createIncident, updateIncident, deleteIncident } = useSOCStore()
  const [showForm, setShowForm] = useState(false)
  const [form, setForm] = useState({ title: '', severity: 'HIGH', description: '' })
  const [loading, setLoading] = useState(false)

  const handleCreate = async (e) => {
    e.preventDefault()
    setLoading(true)
    await createIncident({ ...form, alert_ids: createFromAlerts })
    setForm({ title: '', severity: 'HIGH', description: '' })
    setShowForm(false)
    setLoading(false)
  }

  return (
    <div className="flex flex-col h-full">
      <div className="flex items-center justify-between px-4 py-2 border-b border-gray-800">
        <h3 className="text-sm font-medium text-gray-300">Incidents</h3>
        <button
          onClick={() => setShowForm(f => !f)}
          className="text-xs bg-violet-600 hover:bg-violet-500 text-white px-3 py-1 rounded-lg transition-colors"
        >
          + New
        </button>
      </div>

      {showForm && (
        <form onSubmit={handleCreate} className="p-4 border-b border-gray-800 space-y-3">
          <input
            value={form.title}
            onChange={e => setForm(f => ({ ...f, title: e.target.value }))}
            placeholder="Incident title"
            required
            className="w-full bg-gray-900 border border-gray-700 rounded-lg px-3 py-2 text-sm text-white placeholder-gray-600 focus:outline-none focus:border-violet-500"
          />
          <select
            value={form.severity}
            onChange={e => setForm(f => ({ ...f, severity: e.target.value }))}
            className="w-full bg-gray-900 border border-gray-700 rounded-lg px-3 py-2 text-sm text-gray-300 focus:outline-none focus:border-violet-500"
          >
            {['CRITICAL','HIGH','MEDIUM','LOW'].map(s => (
              <option key={s} value={s}>{s}</option>
            ))}
          </select>
          <textarea
            value={form.description}
            onChange={e => setForm(f => ({ ...f, description: e.target.value }))}
            placeholder="Description (optional)"
            rows={2}
            className="w-full bg-gray-900 border border-gray-700 rounded-lg px-3 py-2 text-sm text-white placeholder-gray-600 focus:outline-none focus:border-violet-500 resize-none"
          />
          <div className="flex gap-2">
            <button type="submit" disabled={loading}
              className="flex-1 bg-violet-600 hover:bg-violet-500 disabled:opacity-50 text-white text-sm py-2 rounded-lg transition-colors">
              Create
            </button>
            <button type="button" onClick={() => setShowForm(false)}
              className="flex-1 border border-gray-700 text-gray-400 text-sm py-2 rounded-lg hover:text-white transition-colors">
              Cancel
            </button>
          </div>
        </form>
      )}

      <div className="flex-1 overflow-y-auto p-3 space-y-2">
        {incidents.length === 0 ? (
          <p className="text-gray-600 text-sm text-center py-8">No incidents yet</p>
        ) : (
          incidents.map(inc => (
            <div key={inc.id} className="bg-gray-900 border border-gray-800 rounded-xl p-3 hover:border-gray-700 transition-colors">
              <div className="flex items-start justify-between gap-2 mb-1">
                <p className="text-sm font-medium text-white">{inc.title}</p>
                <SeverityBadge severity={inc.severity} />
              </div>
              <div className="flex items-center gap-2 mb-2">
                <span className={`text-xs px-2 py-0.5 rounded-full border ${statusColor[inc.status] || statusColor.open}`}>
                  {inc.status}
                </span>
                <span className="text-xs text-gray-600">
                  {new Date(inc.created_at).toLocaleDateString()}
                </span>
              </div>
              {inc.description && (
                <p className="text-xs text-gray-500 mb-2">{inc.description}</p>
              )}
              <div className="flex gap-1 flex-wrap">
                {['investigating','resolved','closed'].map(s => (
                  inc.status !== s && (
                    <button key={s} onClick={() => updateIncident(inc.id, { status: s })}
                      className="text-xs text-gray-500 hover:text-gray-300 px-2 py-0.5 rounded border border-gray-800 hover:border-gray-600 transition-colors">
                      → {s}
                    </button>
                  )
                ))}
                <button onClick={() => deleteIncident(inc.id)}
                  className="text-xs text-gray-600 hover:text-red-400 px-2 py-0.5 rounded border border-gray-800 hover:border-red-900 transition-colors ml-auto">
                  delete
                </button>
              </div>
            </div>
          ))
        )}
      </div>
    </div>
  )
}
