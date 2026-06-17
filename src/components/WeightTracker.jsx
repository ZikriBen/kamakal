import { useState, useEffect } from 'react'
import { useAuth } from '@/lib/AuthContext'
import { saveWeight, getWeightHistory, loadProfile } from '@/lib/store'
import { ArrowRight, Plus } from 'lucide-react'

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

  const handleSave = async () => {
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
              className="w-full px-3 py-3 rounded-xl border bg-muted/30 text-center text-xl font-bold focus:outline-none focus:ring-2 focus:ring-primary/20"
              autoFocus
            />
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
        {history.length > 1 && (
          <div className="bg-white rounded-2xl border p-5">
            <h3 className="font-semibold mb-4 text-center">גרף משקל</h3>
            <svg viewBox="0 0 300 150" className="w-full" dir="ltr">
              {/* Grid lines */}
              {[0, 0.25, 0.5, 0.75, 1].map((pct) => (
                <g key={pct}>
                  <line x1="35" y1={10 + pct * 120} x2="290" y2={10 + pct * 120}
                    stroke="var(--border, #e5e7eb)" strokeWidth="0.5" />
                  <text x="30" y={14 + pct * 120} textAnchor="end" fill="var(--muted-foreground, #9ca3af)" fontSize="8">
                    {(maxW - pct * range).toFixed(0)}
                  </text>
                </g>
              ))}

              {/* Target weight line */}
              {targetWeight && targetWeight >= minW && targetWeight <= maxW && (
                <line
                  x1="35" y1={10 + ((maxW - targetWeight) / range) * 120}
                  x2="290" y2={10 + ((maxW - targetWeight) / range) * 120}
                  stroke="#f59e0b" strokeWidth="1" strokeDasharray="4 3"
                />
              )}

              {/* Line chart */}
              <polyline
                fill="none"
                stroke="var(--primary, #22c55e)"
                strokeWidth="2"
                strokeLinecap="round"
                strokeLinejoin="round"
                points={history.map((h, i) => {
                  const x = 40 + (i / (history.length - 1)) * 245
                  const y = 10 + ((maxW - h.weight) / range) * 120
                  return `${x},${y}`
                }).join(' ')}
              />

              {/* Data points */}
              {history.map((h, i) => {
                const x = 40 + (i / (history.length - 1)) * 245
                const y = 10 + ((maxW - h.weight) / range) * 120
                return (
                  <g key={h.date}>
                    <circle cx={x} cy={y} r="3" fill="var(--primary, #22c55e)" />
                    {(i === 0 || i === history.length - 1 || i % Math.ceil(history.length / 5) === 0) && (
                      <text x={x} y="145" textAnchor="middle" fill="var(--muted-foreground, #9ca3af)" fontSize="7">
                        {new Date(h.date + 'T00:00:00').getDate()}/{new Date(h.date + 'T00:00:00').getMonth() + 1}
                      </text>
                    )}
                  </g>
                )
              })}
            </svg>

            {targetWeight && (
              <div className="flex items-center gap-2 justify-center mt-2">
                <div className="w-4 h-px bg-amber-400 border-t border-dashed border-amber-400" />
                <span className="text-xs text-muted-foreground">יעד: {targetWeight} ק״ג</span>
              </div>
            )}
          </div>
        )}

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
