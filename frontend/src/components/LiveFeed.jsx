import { useEffect, useRef, useState } from 'react'
import { useSOCStore } from '../store/soc'

const sourceColor = {
  auth:    'text-blue-400',
  web:     'text-green-400',
  process: 'text-amber-400',
}

export default function LiveFeed() {
  const { liveFeed, wsConnected } = useSOCStore()
  const bottomRef = useRef(null)
  const [flashKeys, setFlashKeys] = useState({})

  useEffect(() => {
    if (liveFeed.length === 0) return
    const item = liveFeed[0]
    const key = `${item._type}-${item.timestamp}-${item.rule_name || item.line || Math.random()}`
    setFlashKeys(prev => ({ ...prev, [key]: item._type }))
    const timer = setTimeout(() => {
      setFlashKeys(prev => {
        const next = { ...prev }
        delete next[key]
        return next
      })
    }, 1400)
    return () => clearTimeout(timer)
  }, [liveFeed.length])

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: 'smooth' })
  }, [liveFeed.length])

  const getKey = (item) =>
    `${item._type}-${item.timestamp}-${item.rule_name || item.line || ''}`

  const renderItem = (item, i) => {
    const key = getKey(item)
    const flashType = flashKeys[key]

    if (item._type === 'classification') {
      const isCorrect = item.is_correct
      const hasVerdict = isCorrect === true || isCorrect === false

      if (hasVerdict) {
        const anim = isCorrect ? 'animate-flashGreen' : 'animate-flashRed'
        return (
          <div key={i}
            className={`rounded-xl px-3 py-2 border ${flashType ? anim : ''} ${
              isCorrect
                ? 'bg-green-900/20 border-green-900/50'
                : 'bg-red-900/20 border-red-900/50'
            }`}>
            <div className="flex gap-2 items-center">
              <span className="text-gray-500 font-mono">{new Date(item.timestamp).toLocaleTimeString()}</span>
              <span className={`font-bold text-sm ${isCorrect ? 'text-green-400' : 'text-red-400'}`}>
                {isCorrect ? '✅ Correct' : '❌ Wrong'}
              </span>
              <span className={`truncate text-xs ${isCorrect ? 'text-green-300' : 'text-red-300'}`}>
                {item.rule_name} [{item.severity}]
              </span>
            </div>
            {!isCorrect && item.explanation && (
              <p className="text-xs text-red-300/80 mt-1.5 leading-relaxed">{item.explanation}</p>
            )}
            {isCorrect && (
              <p className="text-xs text-green-400/70 mt-0.5">
                {item.ground_truth === 'TP' ? 'Real attack confirmed' : 'Correctly identified as benign'}
              </p>
            )}
          </div>
        )
      }

      const isTP = item.classification === 'TP'
      return (
        <div key={i} className={`flex gap-2 py-1 px-2 rounded-lg ${isTP ? 'bg-green-900/20' : 'bg-gray-900/40'}`}>
          <span className="text-gray-600 font-mono">{new Date(item.timestamp).toLocaleTimeString()}</span>
          <span className={`font-bold ${isTP ? 'text-green-400' : 'text-gray-500'}`}>{isTP ? '✓ TP' : '✗ FP'}</span>
          <span className={`truncate ${isTP ? 'text-green-300' : 'text-gray-500'}`}>{item.rule_name} [{item.severity}]</span>
        </div>
      )
    }

    if (item._type === 'alert') {
      return (
        <div key={i}
          className={`flex gap-2 py-1 rounded-lg px-2 ${flashType ? 'animate-flashRed' : 'bg-red-900/10'}`}>
          <span className="text-gray-600 font-mono flex-shrink-0">{new Date(item.timestamp).toLocaleTimeString()}</span>
          <span className={`text-red-400 flex-shrink-0 ${flashType ? 'animate-pulse' : ''}`}>⚠</span>
          <span className="truncate text-red-300">{item.description || item.raw_line || ''}</span>
        </div>
      )
    }

    return (
      <div key={i}
        className={`flex gap-2 py-0.5 rounded px-1 ${flashType ? 'animate-flashGray' : ''}`}>
        <span className="text-gray-600 font-mono flex-shrink-0">{new Date(item.timestamp).toLocaleTimeString()}</span>
        <span className={`flex-shrink-0 ${sourceColor[item.source] || 'text-gray-500'}`}>
          [{item.source || 'unknown'}]
        </span>
        <span className="truncate text-gray-400">{item.line || ''}</span>
      </div>
    )
  }

  return (
    <div className="flex flex-col h-full">
      <div className="flex items-center justify-between px-4 py-3 border-b border-gray-800">
        <h3 className="text-sm font-semibold text-gray-300">Live Feed</h3>
        <div className="flex items-center gap-2">
          <div className={`w-2 h-2 rounded-full ${wsConnected ? 'bg-green-500 animate-pulse' : 'bg-gray-600'}`} />
          <span className="text-xs text-gray-500">{wsConnected ? 'connected' : 'offline'}</span>
        </div>
      </div>
      <div className="flex-1 overflow-y-auto p-3 space-y-1.5 font-mono text-xs">
        {liveFeed.length === 0 ? (
          <p className="text-gray-700 text-center py-8">No events yet — run sample or stream</p>
        ) : (
          [...liveFeed].reverse().map((item, i) => renderItem(item, i))
        )}
        <div ref={bottomRef} />
      </div>
    </div>
  )
}
