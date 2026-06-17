import { useState } from 'react'
import { X, Check, Sparkles, Calculator, Loader2 } from 'lucide-react'
import { validateCalories } from '@/lib/validation'
import { chatWithLLM } from '@/api/client'
import { MEAL_ESTIMATE_PROMPT } from '@/lib/system-prompt'

const MEAL_TYPES = [
  { key: 'breakfast', label: 'ארוחת בוקר', emoji: '🌅' },
  { key: 'lunch', label: 'ארוחת צהריים', emoji: '☀️' },
  { key: 'dinner', label: 'ארוחת ערב', emoji: '🌙' },
  { key: 'snack', label: 'חטיף', emoji: '🍿' },
]

function guessType() {
  const h = new Date().getHours()
  if (h < 11) return 'breakfast'
  if (h < 15) return 'lunch'
  if (h < 21) return 'dinner'
  return 'snack'
}

export default function SaveMealModal({ onSave, onClose, initialName, initialCalories }) {
  const [name, setName] = useState(initialName || '')
  const [calories, setCalories] = useState(initialCalories || '')
  const [type, setType] = useState(guessType())
  const [mode, setMode] = useState(initialCalories ? 'manual' : null)
  const [estimating, setEstimating] = useState(false)
  const [breakdown, setBreakdown] = useState(null)
  const [estimateError, setEstimateError] = useState(null)

  const caloriesErr = validateCalories(calories)

  const handleEstimate = async () => {
    if (!name.trim()) return
    setEstimating(true)
    setEstimateError(null)
    try {
      const text = await chatWithLLM([
        { role: 'system', content: MEAL_ESTIMATE_PROMPT },
        { role: 'user', content: name.trim() },
      ])
      const match = text.match(/```json\s*([\s\S]*?)```/)
      if (match) {
        const data = JSON.parse(match[1])
        setCalories(String(data.total))
        setBreakdown(data.items)
        if (data.summary && !initialName) setName(data.summary)
      } else {
        setEstimateError('לא הצלחתי להעריך, נסה לתאר שוב')
      }
    } catch {
      setEstimateError('שגיאה בחיבור, נסה שוב')
    }
    setEstimating(false)
  }

  const handleSave = () => {
    if (!name.trim() || !calories || caloriesErr) return
    onSave({
      name: name.trim(),
      calories: parseInt(calories, 10),
      type,
      date: new Date().toISOString().split('T')[0],
      source: mode === 'estimate' ? 'ai-estimate' : 'manual',
    })
  }

  return (
    <div className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-black/40" onClick={onClose}>
      <div
        className="bg-white w-full sm:max-w-md rounded-t-2xl sm:rounded-2xl p-5 space-y-4 animate-in slide-in-from-bottom"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between">
          <button onClick={onClose} className="p-1 rounded-lg hover:bg-muted">
            <X size={20} className="text-muted-foreground" />
          </button>
          <h3 className="font-bold text-lg">הוסף ארוחה</h3>
        </div>

        {/* Meal type */}
        <div className="grid grid-cols-4 gap-2">
          {MEAL_TYPES.map((mt) => (
            <button
              key={mt.key}
              onClick={() => setType(mt.key)}
              className={`flex flex-col items-center gap-1 p-2.5 rounded-xl border text-xs transition-all ${
                type === mt.key
                  ? 'border-primary bg-primary/5 text-primary font-semibold'
                  : 'border-border hover:bg-muted'
              }`}
            >
              <span className="text-lg">{mt.emoji}</span>
              {mt.label}
            </button>
          ))}
        </div>

        {/* Mode selection */}
        {!mode && !initialCalories && (
          <div className="grid grid-cols-2 gap-3">
            <button
              onClick={() => setMode('estimate')}
              className="flex flex-col items-center gap-2 p-4 rounded-xl border-2 border-primary/20 hover:border-primary/50 bg-primary/5 transition-all"
            >
              <Sparkles size={24} className="text-primary" />
              <span className="text-sm font-semibold">חשב לי</span>
              <span className="text-[10px] text-muted-foreground">תאר מה אכלת</span>
            </button>
            <button
              onClick={() => setMode('manual')}
              className="flex flex-col items-center gap-2 p-4 rounded-xl border-2 border-border hover:border-muted-foreground/30 transition-all"
            >
              <Calculator size={24} className="text-muted-foreground" />
              <span className="text-sm font-semibold">אני יודע</span>
              <span className="text-[10px] text-muted-foreground">הזן קלוריות ידנית</span>
            </button>
          </div>
        )}

        {/* Estimate mode */}
        {mode === 'estimate' && (
          <>
            <div>
              <label className="block text-xs text-muted-foreground mb-1">מה אכלת?</label>
              <textarea
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="למשל: חצי פיצה, סלט ירקות ופחית קולה"
                rows={2}
                className="w-full px-3 py-2.5 rounded-xl border bg-muted/30 text-sm focus:outline-none focus:ring-2 focus:ring-primary/20 resize-none"
                dir="rtl"
              />
            </div>

            {!breakdown && (
              <button
                onClick={handleEstimate}
                disabled={!name.trim() || estimating}
                className="w-full py-3 rounded-xl bg-primary text-primary-foreground font-semibold hover:bg-primary/90 transition-colors disabled:opacity-40 flex items-center justify-center gap-2"
              >
                {estimating ? (
                  <>
                    <Loader2 size={18} className="animate-spin" />
                    מחשב...
                  </>
                ) : (
                  <>
                    <Sparkles size={18} />
                    חשב קלוריות
                  </>
                )}
              </button>
            )}

            {estimateError && (
              <p className="text-sm text-red-500 text-center">{estimateError}</p>
            )}

            {breakdown && (
              <div className="bg-muted/30 rounded-xl p-3 space-y-2">
                <p className="text-xs font-semibold text-muted-foreground">פירוט:</p>
                {breakdown.map((item, i) => (
                  <div key={i} className="flex justify-between text-sm">
                    <span className="text-muted-foreground">{item.calories} קל׳</span>
                    <span>{item.name} <span className="text-muted-foreground text-xs">({item.portion})</span></span>
                  </div>
                ))}
                <div className="border-t pt-2 flex justify-between font-bold text-sm">
                  <span>{calories} קל׳</span>
                  <span>סה״כ</span>
                </div>
              </div>
            )}

            {breakdown && (
              <>
                <div>
                  <label className="block text-xs text-muted-foreground mb-1">קלוריות (ניתן לערוך)</label>
                  <input
                    type="number"
                    value={calories}
                    onChange={(e) => setCalories(e.target.value)}
                    className={`w-full px-3 py-2.5 rounded-xl border bg-muted/30 text-sm text-center text-lg font-semibold focus:outline-none focus:ring-2 focus:ring-primary/20 ${caloriesErr ? 'border-red-400' : ''}`}
                  />
                  {caloriesErr && <p className="text-[10px] text-red-500 mt-0.5">{caloriesErr.error}</p>}
                </div>

                <div className="flex gap-2">
                  <button
                    onClick={() => { setBreakdown(null); setCalories(''); }}
                    className="flex-1 py-3 rounded-xl border text-muted-foreground hover:bg-muted/50 transition-colors text-sm"
                  >
                    חשב שוב
                  </button>
                  <button
                    onClick={handleSave}
                    disabled={!name.trim() || !calories || caloriesErr}
                    className="flex-1 py-3 rounded-xl bg-primary text-primary-foreground font-semibold hover:bg-primary/90 transition-colors disabled:opacity-40 flex items-center justify-center gap-2"
                  >
                    <Check size={18} />
                    שמור
                  </button>
                </div>
              </>
            )}
          </>
        )}

        {/* Manual mode */}
        {mode === 'manual' && (
          <>
            <div>
              <label className="block text-xs text-muted-foreground mb-1">שם המנה</label>
              <input
                type="text"
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="למשל: סלט עם חזה עוף"
                className="w-full px-3 py-2.5 rounded-xl border bg-muted/30 text-sm focus:outline-none focus:ring-2 focus:ring-primary/20"
              />
            </div>

            <div>
              <label className="block text-xs text-muted-foreground mb-1">קלוריות</label>
              <input
                type="number"
                value={calories}
                onChange={(e) => setCalories(e.target.value)}
                className={`w-full px-3 py-2.5 rounded-xl border bg-muted/30 text-sm text-center text-lg font-semibold focus:outline-none focus:ring-2 focus:ring-primary/20 ${caloriesErr ? 'border-red-400' : ''}`}
              />
              {caloriesErr && <p className="text-[10px] text-red-500 mt-0.5">{caloriesErr.error}</p>}
            </div>

            <button
              onClick={handleSave}
              disabled={!name.trim() || !calories || caloriesErr}
              className="w-full py-3 rounded-xl bg-primary text-primary-foreground font-semibold hover:bg-primary/90 transition-colors disabled:opacity-40 flex items-center justify-center gap-2"
            >
              <Check size={18} />
              שמור
            </button>
          </>
        )}

        {/* Back to mode selection */}
        {mode && !initialCalories && (
          <button
            onClick={() => { setMode(null); setBreakdown(null); setEstimateError(null); }}
            className="w-full text-xs text-muted-foreground hover:text-foreground transition-colors"
          >
            ← חזור לבחירה
          </button>
        )}
      </div>
    </div>
  )
}
