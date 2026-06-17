import { useState, useEffect } from 'react'
import { useAuth } from '@/lib/AuthContext'
import { saveWeight, getWeightHistory, loadProfile } from '@/lib/store'
import { ArrowRight, Plus } from 'lucide-react'
import { validateWeight } from '@/lib/validation'

export default function WeightTracker({ onBack }) {
  const { user } = useAuth()
  const [history, setHistory] = useState([])
  const [loading, setLoading] = useState(true)
  const [showInput, setShowInput] = useState(false)
  const [newWeight, setNewWeight] = useState('')
  const [targetWeight, setTargetWeight] = useState(null)

  const load = async () => {
    const [h, profile] = await Promise.all([
      getWeightHistory(user?.uid),
      loadProfile(user?.uid),
    ])
    setHistory(h)
    if (profile.targetWeight) setTargetWeight(parseFloat(profile.targetWeight))
    if (profile.weight && !newWeight) setNewWeight(profile.weight)
    setLoading(false)
  }

  useEffect(() => { load() }, [user?.uid])

  const newWeightErr = validateWeight(newWeight)

  const handleSave = async () => {
    if (newWeightErr) return
    const w = parseFloat(newWeight)
    if (!w) return
    const today = new Date().toISOString().split('T')[0]
    await saveWeight(user?.uid, { date: today, weight: w })
    setShowInput(false)
    setNewWeight('')
    await load()
  }

  const minW = history.length > 0 ? Math.min(...history.map((h) => h.weight)) - 2 : 60
  const maxW = history.length > 0 ? Math.max(...history.map((h) => h.weight)) + 2 : 100
  const range = maxW - minW || 1

  const latest = history.length > 0 ? history[history.length - 1] : null
  const first = history.length > 1 ? history[0] : null
  const change = latest && first ? (latest.weight - first.weight).toFixed(1) : null

  const bmi = latest
    ? (() => {
        return null
      })()
    : null

  return (
    <div className="min-h-screen bg-gradient-to-b from-purple-50/80 to-white">
      <header className="flex items-center justify-between px-4 py-3 border-b bg-white/80 backdrop-blur-sm sticky top-0 z-10">
        <div />
        <h1 className="text-lg font-bold">מעקב משקל</h1>
        <button onClick={onBack} className="p-2 rounded-lg hover:bg-muted text-muted-foreground transition-colors" title="חזרה">
          <ArrowRight size={20} />
        </button>
      </header>

      <div className="px-5 py-6 max-w-md mx-auto space-y-5">
        {/* Current weight card */}
        <div className="bg-white rounded-2xl border p-5 text-center space-y-2">
          {latest ? (
            <>
              <p className="text-sm text-muted-foreground">משקל נוכחי</p>
              <p className="text-4xl font-bold">{latest.weight} <span className="text-lg text-muted-foreground">ק״ג</span></p>
              {change && (
                <p className={`text-sm font-medium ${parseFloat(change) < 0 ? 'text-green-500' : parseFloat(change) > 0 ? 'text-red-500' : 'text-muted-foreground'}`}>
                  {parseFloat(change) > 0 ? '+' : ''}{change} ק״ג מאז ההתחלה
                </p>
              )}
              {targetWeight && (
                <p className="text-xs text-muted-foreground">
                  יעד: {targetWeight} ק״ג • נשארו {Math.abs(latest.weight - targetWeight).toFixed(1)} ק״ג
                </p>
              )}
            </>
          ) : (
            <>
              <p className="text-4xl">⚖️</p>
              <p className="text-sm text-muted-foreground">עדיין לא נרשם משקל</p>
            </>
          )}
        </div>

        {/* Add weight button/form */}
        {showInput ? (
          <div className="bg-white rounded-2xl border p-5 space-y-3">
            <label className="block text-xs text-muted-foreground">משקל (ק״ג)</label>
            <input
              type="number"
              step="0.1"
              value={newWeight}
              onChange={(e) => setNewWeight(e.target.value)}
              className={`w-full px-3 py-3 rounded-xl border bg-muted/30 text-center text-xl font-bold focus:outline-none focus:ring-2 focus:ring-primary/20 ${newWeightErr ? 'border-red-400' : ''}`}
              autoFocus
            />
            {newWeightErr && <p className="text-[10px] text-red-500 mt-0.5">{newWeightErr.error}</p>}
            <div className="flex gap-2">
              <button onClick={() => setShowInput(false)}
                className="flex-1 py-2.5 rounded-xl border hover:bg-muted text-sm">ביטול</button>
              <button onClick={handleSave} disabled={!newWeight}
                className="flex-1 py-2.5 rounded-xl bg-primary text-primary-foreground font-semibold text-sm disabled:opacity-40">שמור</button>
            </div>
          </div>
        ) : (
          <button onClick={() => setShowInput(true)}
            className="w-full py-3 rounded-xl bg-primary text-primary-foreground font-semibold hover:bg-primary/90 transition-colors flex items-center justify-center gap-2">
            <Plus size={18} />
            רשום משקל היום
          </button>
        )}

        {/* Weight chart */}
        {history.length > 1 && (() => {
          const chartH = 120, padTop = 15, padBot = 25, padL = 38, padR = 10, svgW = 300, svgH = chartH + padTop + padBot
          const pts = history.map((h, i) => ({
            x: padL + (i / (history.length - 1)) * (svgW - padL - padR),
            y: padTop + ((maxW - h.weight) / range) * chartH,
            ...h,
          }))
          const areaPoints = pts.map(p => `${p.x},${p.y}`).join(' ')
          const areaPath = `${pts[0].x},${padTop + chartH} ${areaPoints} ${pts[pts.length - 1].x},${padTop + chartH}`

          return (
            <div className="bg-white rounded-2xl border p-5">
              <h3 className="font-semibold mb-4 text-center">גרף משקל</h3>
              <svg viewBox={`0 0 ${svgW} ${svgH}`} className="w-full" dir="ltr">
                <defs>
                  <linearGradient id="weightFill" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="0%" stopColor="#22c55e" stopOpacity="0.25" />
                    <stop offset="100%" stopColor="#22c55e" stopOpacity="0.02" />
                  </linearGradient>
                  <filter id="glow">
                    <feGaussianBlur stdDeviation="2" result="blur" />
                    <feMerge><feMergeNode in="blur" /><feMergeNode in="SourceGraphic" /></feMerge>
                  </filter>
                </defs>

                {/* Grid lines */}
                {[0, 0.25, 0.5, 0.75, 1].map((pct) => (
                  <g key={pct}>
                    <line x1={padL} y1={padTop + pct * chartH} x2={svgW - padR} y2={padTop + pct * chartH}
                      stroke="#f0f0f0" strokeWidth="0.5" />
                    <text x={padL - 4} y={padTop + pct * chartH + 3} textAnchor="end" fill="#b0b0b0" fontSize="7" fontFamily="sans-serif">
                      {(maxW - pct * range).toFixed(0)}
                    </text>
                  </g>
                ))}

                {/* Target weight line */}
                {targetWeight && targetWeight >= minW && targetWeight <= maxW && (
                  <g>
                    <line
                      x1={padL} y1={padTop + ((maxW - targetWeight) / range) * chartH}
                      x2={svgW - padR} y2={padTop + ((maxW - targetWeight) / range) * chartH}
                      stroke="#f59e0b" strokeWidth="1" strokeDasharray="5 3" opacity="0.7"
                    />
                    <text
                      x={svgW - padR + 2} y={padTop + ((maxW - targetWeight) / range) * chartH + 3}
                      fill="#f59e0b" fontSize="6" fontFamily="sans-serif"
                    >🎯</text>
                  </g>
                )}

                {/* Area fill */}
                <polygon points={areaPath} fill="url(#weightFill)" />

                {/* Line */}
                <polyline
                  fill="none"
                  stroke="#22c55e"
                  strokeWidth="2.5"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  filter="url(#glow)"
                  points={areaPoints}
                />

                {/* Data points + labels */}
                {pts.map((p, i) => {
                  const showLabel = i === 0 || i === pts.length - 1 || i % Math.ceil(pts.length / 5) === 0
                  const isLast = i === pts.length - 1
                  return (
                    <g key={p.date}>
                      {isLast && <circle cx={p.x} cy={p.y} r="6" fill="#22c55e" opacity="0.15" />}
                      <circle cx={p.x} cy={p.y} r={isLast ? 4 : 3} fill="#fff" stroke="#22c55e" strokeWidth={isLast ? 2.5 : 1.5} />
                      {isLast && (
                        <text x={p.x} y={p.y - 8} textAnchor="middle" fill="#22c55e" fontSize="8" fontWeight="bold" fontFamily="sans-serif">
                          {p.weight}
                        </text>
                      )}
                      {showLabel && (
                        <text x={p.x} y={svgH - 3} textAnchor="middle" fill="#b0b0b0" fontSize="7" fontFamily="sans-serif">
                          {new Date(p.date + 'T00:00:00').getDate()}/{new Date(p.date + 'T00:00:00').getMonth() + 1}
                        </text>
                      )}
                    </g>
                  )
                })}
              </svg>

              {targetWeight && (
                <div className="flex items-center gap-2 justify-center mt-2">
                  <div className="w-5 border-t border-dashed border-amber-400" />
                  <span className="text-[10px] text-muted-foreground">יעד: {targetWeight} ק״ג</span>
                </div>
              )}
            </div>
          )
        })()}

        {/* History list */}
        {history.length > 0 && (
          <div className="bg-white rounded-2xl border p-5">
            <h3 className="font-semibold mb-3 text-center">היסטוריה</h3>
            <div className="divide-y max-h-60 overflow-y-auto">
              {[...history].reverse().map((entry, i) => {
                const prev = history.length > 1 && i < history.length - 1
                  ? [...history].reverse()[i + 1]
                  : null
                const diff = prev ? (entry.weight - prev.weight).toFixed(1) : null
                return (
                  <div key={entry.date} className="flex items-center justify-between py-2.5">
                    {diff && (
                      <span className={`text-xs font-medium ${parseFloat(diff) < 0 ? 'text-green-500' : parseFloat(diff) > 0 ? 'text-red-500' : 'text-muted-foreground'}`}>
                        {parseFloat(diff) > 0 ? '+' : ''}{diff}
                      </span>
                    )}
                    <div className="flex items-center gap-3 mr-auto">
                      <span className="text-sm font-medium">{entry.weight} ק״ג</span>
                      <span className="text-xs text-muted-foreground">
                        {new Date(entry.date + 'T00:00:00').toLocaleDateString('he-IL', { day: 'numeric', month: 'short' })}
                      </span>
                    </div>
                  </div>
                )
              })}
            </div>
          </div>
        )}
      </div>
    </div>
  )
}
