import { useState } from 'react'
import { X, Check } from 'lucide-react'

const MEAL_TYPES = [
  { key: 'breakfast', label: 'ארוחת בוקר', emoji: '🌅' },
  { key: 'lunch', label: 'ארוחת צהריים', emoji: '☀️' },
  { key: 'dinner', label: 'ארוחת ערב', emoji: '🌙' },
  { key: 'snack', label: 'חטיף', emoji: '🍿' },
]

export default function SaveMealModal({ onSave, onClose, initialName, initialCalories }) {
  const [name, setName] = useState(initialName || '')
  const [calories, setCalories] = useState(initialCalories || '')
  const [type, setType] = useState('lunch')

  const handleSave = () => {
    if (!name.trim() || !calories) return
    onSave({
      name: name.trim(),
      calories: parseInt(calories, 10),
      type,
      date: new Date().toISOString().split('T')[0],
      source: 'ai',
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
          <h3 className="font-bold text-lg">שמור ארוחה</h3>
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

        {/* Name */}
        <div>
          <label className="block text-xs text-muted-foreground mb-1">שם המנה</label>
          <input
            type="text"
            value={name}
            onChange={(e) => setName(e.target.value)}
            className="w-full px-3 py-2.5 rounded-xl border bg-muted/30 text-sm focus:outline-none focus:ring-2 focus:ring-primary/20"
          />
        </div>

        {/* Calories */}
        <div>
          <label className="block text-xs text-muted-foreground mb-1">קלוריות</label>
          <input
            type="number"
            value={calories}
            onChange={(e) => setCalories(e.target.value)}
            className="w-full px-3 py-2.5 rounded-xl border bg-muted/30 text-sm text-center text-lg font-semibold focus:outline-none focus:ring-2 focus:ring-primary/20"
          />
        </div>

        <button
          onClick={handleSave}
          disabled={!name.trim() || !calories}
          className="w-full py-3 rounded-xl bg-primary text-primary-foreground font-semibold hover:bg-primary/90 transition-colors disabled:opacity-40 flex items-center justify-center gap-2"
        >
          <Check size={18} />
          שמור
        </button>
      </div>
    </div>
  )
}
