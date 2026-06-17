import { useState, useEffect } from 'react'
import { useAuth } from '@/lib/AuthContext'
import { getMealsByDate } from '@/lib/store'
import { Flame, Plus, Trash2, ChevronDown } from 'lucide-react'
import { deleteMeal } from '@/lib/store'

const MEAL_EMOJI = { breakfast: '🌅', lunch: '☀️', dinner: '🌙', snack: '🍿' }
const MEAL_LABEL = { breakfast: 'בוקר', lunch: 'צהריים', dinner: 'ערב', snack: 'חטיף' }

export default function MyDayCard({ dailyTarget, onAddMeal }) {
  const { user } = useAuth()
  const [meals, setMeals] = useState([])
  const [expanded, setExpanded] = useState(false)
  const [loading, setLoading] = useState(true)

  const today = new Date().toISOString().split('T')[0]

  const loadMeals = async () => {
    const m = await getMealsByDate(user?.uid, today)
    setMeals(m)
    setLoading(false)
  }

  useEffect(() => {
    loadMeals()
  }, [user?.uid])

  const handleDelete = async (mealId) => {
    await deleteMeal(user?.uid, mealId)
    loadMeals()
  }

  const totalCalories = meals.reduce((sum, m) => sum + (m.calories || 0), 0)
  const target = dailyTarget || 2000
  const pct = Math.min(100, Math.round((totalCalories / target) * 100))
  const isOver = totalCalories > target

  if (loading) return null

  return (
    <div className="bg-white rounded-2xl border shadow-sm overflow-hidden">
      <button
        onClick={() => setExpanded(!expanded)}
        className="w-full p-4 text-right"
      >
        <div className="flex items-center justify-between mb-3">
          <span className="text-xs text-muted-foreground">{meals.length} ארוחות היום</span>
          <div className="flex items-center gap-2">
            <Flame size={18} className={isOver ? 'text-red-500' : 'text-primary'} />
            <span className="font-bold text-sm">היום שלי</span>
          </div>
        </div>

        {/* Progress bar */}
        <div className="flex items-center gap-3" dir="ltr">
          <span className={`text-sm font-bold min-w-[2.5rem] ${isOver ? 'text-red-500' : 'text-foreground'}`}>
            {totalCalories.toLocaleString()}
          </span>
          <div className="flex-1 h-3 bg-muted rounded-full overflow-hidden">
            <div
              className={`h-full rounded-full transition-all duration-500 ${
                isOver ? 'bg-red-500' : pct > 80 ? 'bg-orange-400' : 'bg-primary'
              }`}
              style={{ width: `${pct}%` }}
            />
          </div>
          <span className="text-xs text-muted-foreground whitespace-nowrap">
            {target.toLocaleString()}
          </span>
        </div>

        <p className="text-xs text-muted-foreground mt-2 text-center">
          {isOver
            ? `עברת את היעד ב-${(totalCalories - target).toLocaleString()} קלוריות`
            : `נשארו ${(target - totalCalories).toLocaleString()} קלוריות`}
        </p>

        <div className="flex items-center justify-center mt-2 gap-1 text-primary text-xs font-medium">
          <Plus size={14} />
          <span>לחץ לפירוט והוספת ארוחה</span>
          <ChevronDown size={14} className={`transition-transform ${expanded ? 'rotate-180' : ''}`} />
        </div>
      </button>

      {/* Expanded meal list */}
      {expanded && (
        <div className="border-t px-4 pb-3">
          {meals.length === 0 ? (
            <p className="text-sm text-muted-foreground text-center py-4">
              עדיין לא נרשמו ארוחות היום
            </p>
          ) : (
            <div className="divide-y">
              {meals.map((meal) => (
                <div key={meal.id} className="flex items-center justify-between py-2.5">
                  <button
                    onClick={(e) => { e.stopPropagation(); handleDelete(meal.id) }}
                    className="p-1 rounded hover:bg-red-50 text-muted-foreground hover:text-red-500 transition-colors"
                  >
                    <Trash2 size={14} />
                  </button>
                  <div className="flex items-center gap-2 flex-1 justify-end mr-2">
                    <div className="text-left">
                      <span className="text-sm font-medium">{meal.calories} קל׳</span>
                    </div>
                    <div className="text-right">
                      <span className="text-sm">{meal.name}</span>
                    </div>
                    <span className="text-base">{MEAL_EMOJI[meal.type] || '🍽️'}</span>
                  </div>
                </div>
              ))}
            </div>
          )}

          <button
            onClick={(e) => { e.stopPropagation(); onAddMeal?.() }}
            className="w-full mt-2 py-2 rounded-xl border border-dashed border-primary/30 text-primary text-sm font-medium hover:bg-primary/5 transition-colors flex items-center justify-center gap-1.5"
          >
            <Plus size={16} />
            הוסף ארוחה
          </button>
        </div>
      )}
    </div>
  )
}
