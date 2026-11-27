const styles = {
  CRITICAL: 'bg-red-900/50 text-red-300 border border-red-800',
  HIGH:     'bg-orange-900/50 text-orange-300 border border-orange-800',
  MEDIUM:   'bg-amber-900/50 text-amber-300 border border-amber-800',
  LOW:      'bg-gray-800 text-gray-400 border border-gray-700',
}

export default function SeverityBadge({ severity }) {
  return (
    <span className={`text-xs px-2 py-0.5 rounded-full font-medium ${styles[severity] || styles.LOW}`}>
      {severity}
    </span>
  )
}
