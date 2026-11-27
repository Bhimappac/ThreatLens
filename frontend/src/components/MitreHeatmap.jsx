const TACTICS = [
  { id: 'Reconnaissance',        color: '#7c3aed' },
  { id: 'Initial Access',        color: '#dc2626' },
  { id: 'Execution',             color: '#ea580c' },
  { id: 'Persistence',           color: '#d97706' },
  { id: 'Privilege Escalation',  color: '#ca8a04' },
  { id: 'Defense Evasion',       color: '#65a30d' },
  { id: 'Credential Access',     color: '#0891b2' },
  { id: 'Discovery',             color: '#2563eb' },
  { id: 'Lateral Movement',      color: '#7c3aed' },
  { id: 'Collection',            color: '#db2777' },
  { id: 'Exfiltration',          color: '#dc2626' },
  { id: 'Impact',                color: '#991b1b' },
]

export default function MitreHeatmap({ tactics = [] }) {
  const tacticMap = {}
  tactics.forEach(t => { tacticMap[t.mitre_tactic] = t.count })

  return (
    <div>
      <div className="flex items-center justify-between mb-3">
        <h3 className="text-sm font-medium text-gray-300">MITRE ATT&CK Coverage</h3>
        <span className="text-xs text-gray-600 font-mono">active tactics highlighted</span>
      </div>
      <div className="grid grid-cols-3 gap-2">
        {TACTICS.map(tactic => {
          const count = tacticMap[tactic.id] || 0
          const active = count > 0
          return (
            <div
              key={tactic.id}
              className="rounded-xl p-3 border transition-all"
              style={active ? {
                backgroundColor: tactic.color + '22',
                borderColor: tactic.color + '88',
              } : { backgroundColor: '#111827', borderColor: '#1f2937' }}
            >
              <p className="text-xs font-semibold leading-tight"
                style={{ color: active ? tactic.color : '#374151' }}>
                {tactic.id}
              </p>
              {active ? (
                <p className="text-xs mt-1 font-mono" style={{ color: tactic.color + 'bb' }}>
                  {count} alert{count > 1 ? 's' : ''}
                </p>
              ) : (
                <p className="text-xs mt-1 text-gray-800">—</p>
              )}
            </div>
          )
        })}
      </div>
    </div>
  )
}
