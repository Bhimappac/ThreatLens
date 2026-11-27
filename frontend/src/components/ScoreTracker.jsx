export default function ScoreTracker({ correct = 0, wrong = 0, classified = 0, total = 0 }) {
  const accuracy = classified > 0 ? Math.round((correct / classified) * 100) : null
  const remaining = total - classified

  return (
    <div className="bg-gray-900 border border-gray-800 rounded-xl p-4">
      <p className="text-xs font-medium text-gray-400 mb-3">Analyst Score</p>
      <div className="flex items-center gap-4 mb-3">
        <div className="text-center">
          <p className="text-2xl font-semibold text-green-400">{correct}</p>
          <p className="text-xs text-gray-600">correct</p>
        </div>
        <div className="text-center">
          <p className="text-2xl font-semibold text-red-400">{wrong}</p>
          <p className="text-xs text-gray-600">wrong</p>
        </div>
        <div className="text-center">
          <p className="text-2xl font-semibold text-gray-400">{remaining}</p>
          <p className="text-xs text-gray-600">remaining</p>
        </div>
        {accuracy !== null && (
          <div className="ml-auto text-center">
            <p className={`text-2xl font-semibold ${accuracy >= 80 ? 'text-green-400' : accuracy >= 60 ? 'text-amber-400' : 'text-red-400'}`}>
              {accuracy}%
            </p>
            <p className="text-xs text-gray-600">accuracy</p>
          </div>
        )}
      </div>
      {classified > 0 && (
        <div className="w-full bg-gray-800 rounded-full h-1.5">
          <div className="bg-green-500 h-1.5 rounded-full transition-all"
            style={{ width: `${accuracy}%` }} />
        </div>
      )}
      {remaining > 0 && (
        <p className="text-xs text-gray-600 mt-2">
          {remaining} alert{remaining > 1 ? 's' : ''} left to classify
        </p>
      )}
      {remaining === 0 && classified > 0 && (
        <p className={`text-xs mt-2 font-medium ${accuracy >= 80 ? 'text-green-400' : accuracy >= 60 ? 'text-amber-400' : 'text-red-400'}`}>
          {accuracy >= 80 ? '🏆 Excellent analyst!' : accuracy >= 60 ? '👍 Good work — review the misses' : '📚 Review the explanations and try again'}
        </p>
      )}
    </div>
  )
}
