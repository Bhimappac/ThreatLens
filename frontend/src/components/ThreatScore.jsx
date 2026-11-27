export default function ThreatScore({ score = 0 }) {
  const r = 40
  const circ = 2 * Math.PI * r
  const fill = (score / 100) * circ
  const color = score >= 70 ? '#ef4444' : score >= 40 ? '#f97316' : '#22c55e'
  const label = score >= 70 ? 'CRITICAL' : score >= 40 ? 'ELEVATED' : 'NORMAL'

  return (
    <div className="flex flex-col items-center">
      <svg width="100" height="100" viewBox="0 0 100 100">
        <circle cx="50" cy="50" r={r} fill="none" stroke="#1f2937" strokeWidth="8" />
        <circle cx="50" cy="50" r={r} fill="none" stroke={color} strokeWidth="8"
          strokeDasharray={`${fill} ${circ}`} strokeLinecap="round"
          transform="rotate(-90 50 50)" />
        <text x="50" y="46" textAnchor="middle" dominantBaseline="central"
          style={{ fill: color, fontSize: '22px', fontWeight: 600, fontFamily: 'Inter' }}>
          {score}
        </text>
        <text x="50" y="66" textAnchor="middle" dominantBaseline="central"
          style={{ fill: '#6b7280', fontSize: '9px', fontFamily: 'Inter' }}>
          / 100
        </text>
      </svg>
      <span className="text-xs font-medium mt-1" style={{ color }}>{label}</span>
    </div>
  )
}
