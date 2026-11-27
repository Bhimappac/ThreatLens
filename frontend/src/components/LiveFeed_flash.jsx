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
  const [newIds, setNewIds] = useState(new Set())

  useEffect(() => {
    if (liveFeed.length === 0) return
    const latest = liveFeed[0]
    const key = `${latest._type}-${latest.timestamp}-${latest.rule_name || latest.line}`
    setNewIds(prev => new Set([...prev, key]))
    const timer = setTimeout(() => {
      setNewIds(prev => {
        const next = new Set(prev)
        next.delete(key)
        return next
      })
    }, 1200)
    return () => clearTimeout(timer)
  }, [liveFeed.length])

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: 'smooth' })
  }, [liveFeed.length])

  const getKey = (item) =>
    `${item._type}-${item.timestamp}-${item.rule_name || item.line}`

  const renderItem = (item, i) => {
    const key = getKey(item)
    const isNew = newIds.has(key)

    if (item._type === 'classification') {
      const correct = item.is_correct
      const unknown = item.is_correct === null || item.is_correct === undefined
      if (unknown) {
        return (
          <div key={i} className={`rounded px-2 py-1 transition-all duration-700 ${isNew ? 'bg-gray-700/60 scale-[1.01]' : 'bg-gray-900/40'}`}>
            <div className="flex gap-2 items-center">
              <span className="text-gray-600 font-mono">{new Date(item.timestamp).toLocaleTimeString()}</span>
              <span className="text-gray-400">{item.classification === 'TP' ? '✓ TP' : '✗ FP'}</span>
              <span className="text-gray-500 truncate">{item.rule_name}</span>
            </div>
          </div>
        )
      }
      return (
        <div key={i} className={`rounded px-2 py-1.5 border transition-all duration-700 ${
          isNew ? 'scale-[1.02] shadow-lg' : ''
        } ${correct
          ? 'bg-green-900/20 border-green-900/50'
          : 'bg-red-900/20 border-red-900/50'}`}>
          <div className="flex gap-2 items-center">
            <span className="text-gray-600 font-mono text-xs">{new Date(item.timestamp).toLocaleTimeString()}</span>
            <span className={`font-bold text-sm ${correct ? 'text-green-400' : 'text-red-400'}`}>
              {correct ? '✅ Correct' : '❌ Wrong'}
            </span>
            <span className={`text-xs truncate ${correct ? 'text-green-300' : 'text-red-300'}`}>
              {item.rule_name}
            </span>
          </div>
          {!correct && item.explanation && (
            <p className="text-xs text-red-300/80 mt-1 leading-relaxed pl-1">{item.explanation}</p>
          )}
          {correct && (
            <p className="text-xs text-green-400/70 mt-0.5 pl-1">
              {item.ground_truth === 'TP' ? 'Real attack confirmed' : 'Correctly identified as benign'}
            </p>
          )}
        </div>
      )
    }

    // Alert item — flash red on arrival
    if (item._type === 'alert') {
      return (
        <div key={i} className={`flex gap-2 py-0.5 rounded px-1 transition-all duration-700 ${
          isNew ? 'bg-red-500/20 scale-[1.01]' : 'bg-red-900/10'
        }`}>
          <span className="text-gray-600 font-mono text-xs flex-shrink-0">
            {new Date(item.timestamp).toLocaleTimeString()}
          </span>
          <span className={`text-red-400 flex-shrink-0 transition-all ${isNew ? 'animate-pulse' : ''}`}>⚠</span>
          <span className="truncate text-xs text-red-300">{item.description || item.raw_line || ''}</span>
        </div>
      )
    }

    // Normal event item — subtle highlight on arrival
    return (
      <div key={i} className={`flex gap-2 py-0.5 rounded transition-all duration-700 ${
        isNew ? 'bg-gray-700/40' : ''
      }`}>
        <span className="text-gray-600 font-mono text-xs flex-shrink-0">
          {new Date(item.timestamp).toLocaleTimeString()}
        </span>
        <span className={`text-xs flex-shrink-0 ${sourceColor[item.source] || 'text-gray-500'}`}>
          [{item.source || 'unknown'}]
        </span>
        <span className="truncate text-xs text-gray-400">{item.line || ''}</span>
      </div>
    )
  }

  return (
    <div className="flex flex-col h-full">
      <div className="flex items-center justify-between px-4 py-2 border-b border-gray-800">
        <h3 className="text-sm font-medium text-gray-300">Live Feed</h3>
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
