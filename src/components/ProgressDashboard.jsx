import { useState, useEffect } from 'react'
import { useAuth } from '@/lib/AuthContext'
import { getMealsInRange, loadProfile } from '@/lib/store'
import { TrendingDown, TrendingUp, Minus } from 'lucide-react'

function calcDailyTarget(profile) {
  const { gender, age, weight, height, activity, goal } = profile || {}
  if (!gender || !age || !weight || !height) return 2000
  const w = parseFloat(weight), h = parseFloat(height), a = parseFloat(age)
  if (!w || !h || !a) return 2000
  const bmr = gender === 'male' ? 10 * w + 6.25 * h - 5 * a + 5 : 10 * w + 6.25 * h - 5 * a - 161
  const factors = { sedentary: 1.2, light: 1.375, moderate: 1.55, active: 1.725 }
  const tdee = Math.round(bmr * (factors[activity] || 1.2))
  if (goal === 'lose') return tdee - 500
  if (goal === 'gain') return tdee + 500
  return tdee
}

function getDaysArray(numDays) {
  const days = []
  for (let i = numDays - 1; i >= 0; i--) {
    const d = new Date()
    d.setDate(d.getDate() - i)
    days.push(d.toISOString().split('T')[0])
  }
  return days
}

const DAY_NAMES = ['א׳', 'ב׳', 'ג׳', 'ד׳', 'ה׳', 'ו׳', 'ש׳']

export default function ProgressDashboard() {
  const { user } = useAuth()
  const [range, setRange] = useState(7)
  const [dailyData, setDailyData] = useState([])
  const [target, setTarget] = useState(2000)
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    const load = async () => {
      setLoading(true)
      const profile = await loadProfile(user?.uid)
      setTarget(calcDailyTarget(profile))

      const days = getDaysArray(range)
      const startDate = days[0]
      const endDate = days[days.length - 1]
      const meals = await getMealsInRange(user?.uid, startDate, endDate)

      const byDate = {}
      days.forEach((d) => (byDate[d] = { date: d, calories: 0, meals: 0 }))
      meals.forEach((m) => {
        if (byDate[m.date]) {
          byDate[m.date].calories += m.calories || 0
          byDate[m.date].meals += 1
        }
      })
      setDailyData(days.map((d) => byDate[d]))
      setLoading(false)
    }
    load()
  }, [user?.uid, range])

  const totalMeals = dailyData.reduce((s, d) => s + d.meals, 0)
  const daysWithData = dailyData.filter((d) => d.meals > 0).length
  const totalCalories = dailyData.reduce((s, d) => s + d.calories, 0)
  const avgCalories = daysWithData > 0 ? Math.round(totalCalories / daysWithData) : 0
  const avgVsTarget = avgCalories - target
  const daysOverTarget = dailyData.filter((d) => d.meals > 0 && d.calories > target).length
  const daysUnderTarget = dailyData.filter((d) => d.meals > 0 && d.calories <= target).length

  let streak = 0
  for (let i = dailyData.length - 1; i >= 0; i--) {
    if (dailyData[i].meals > 0) streak++
    else break
  }

  const maxCal = Math.max(target, ...dailyData.map((d) => d.calories))

  return (
    <div className="min-h-screen bg-gradient-to-b from-indigo-50/80 to-white pb-20">
      <header className="flex items-center justify-center px-4 py-3 border-b bg-white/80 backdrop-blur-sm sticky top-0 z-10">
        <h1 className="text-lg font-bold">מעקב התקדמות</h1>
      </header>

      <div className="px-5 py-6 max-w-md mx-auto space-y-5">
        {/* Range toggle */}
        <div className="flex gap-2 bg-white rounded-xl border p-1">
          {[7, 14, 30].map((n) => (
            <button key={n} onClick={() => setRange(n)}
              className={`flex-1 py-2 rounded-lg text-sm font-medium transition-all ${range === n ? 'bg-primary text-primary-foreground' : 'hover:bg-muted'}`}>
              {n} ימים
            </button>
          ))}
        </div>

        {/* Summary verdict */}
        {daysWithData > 0 && (
          <div className={`rounded-2xl p-4 text-center ${
            avgVsTarget <= 0 ? 'bg-green-50 border border-green-200' : 'bg-orange-50 border border-orange-200'
          }`}>
            <div className="flex items-center justify-center gap-2 mb-1">
              {avgVsTarget < -100 ? <TrendingDown size={20} className="text-green-600" /> :
               avgVsTarget > 100 ? <TrendingUp size={20} className="text-orange-600" /> :
               <Minus size={20} className="text-blue-600" />}
              <span className="font-bold text-lg">
                {avgVsTarget <= 0 ? 'מצוין! אתה ביעד' : `ממוצע גבוה ב-${avgVsTarget.toLocaleString()} קל׳`}
              </span>
            </div>
            <p className="text-xs text-muted-foreground">
              ממוצע יומי: {avgCalories.toLocaleString()} קל׳ מתוך יעד {target.toLocaleString()} קל׳
            </p>
          </div>
        )}

        {/* Stats grid */}
        <div className="grid grid-cols-4 gap-2">
          <div className="bg-white rounded-xl border p-3 text-center">
            <p className="text-xl font-bold text-primary">{avgCalories.toLocaleString()}</p>
            <p className="text-[10px] text-muted-foreground">ממוצע יומי</p>
          </div>
          <div className="bg-white rounded-xl border p-3 text-center">
            <p className="text-xl font-bold text-orange-500">{totalMeals}</p>
            <p className="text-[10px] text-muted-foreground">ארוחות</p>
          </div>
          <div className="bg-white rounded-xl border p-3 text-center">
            <p className="text-xl font-bold text-green-500">{daysUnderTarget}</p>
            <p className="text-[10px] text-muted-foreground">ימים ביעד</p>
          </div>
          <div className="bg-white rounded-xl border p-3 text-center">
            <p className="text-xl font-bold text-purple-500">{streak}</p>
            <p className="text-[10px] text-muted-foreground">רצף ימים</p>
          </div>
        </div>

        {/* Bar chart */}
        <div className="bg-white rounded-2xl border p-5">
          <div className="flex items-center justify-between mb-4">
            <span className="text-xs text-muted-foreground">
              <span className="inline-block w-2 h-2 rounded-full bg-primary ml-1" /> ביעד
              <span className="inline-block w-2 h-2 rounded-full bg-red-400 mr-3 ml-1" /> מעל היעד
            </span>
            <h3 className="font-semibold">קלוריות יומיות</h3>
          </div>
          {loading ? (
            <div className="flex justify-center py-8">
              <div className="animate-spin rounded-full h-6 w-6 border-b-2 border-primary" />
            </div>
          ) : (
            <div className="space-y-1.5">
              {[...dailyData].reverse().map((day) => {
                const pct = maxCal > 0 ? (day.calories / maxCal) * 100 : 0
                const targetPct = maxCal > 0 ? (target / maxCal) * 100 : 0
                const isOver = day.calories > target
                const dayDate = new Date(day.date + 'T00:00:00')
                const dayName = DAY_NAMES[dayDate.getDay()]
                const dayNum = dayDate.getDate()
                const isToday = day.date === new Date().toISOString().split('T')[0]

                return (
                  <div key={day.date} className={`flex items-center gap-2 rounded-lg px-1 py-0.5 ${isToday ? 'bg-primary/5 ring-1 ring-primary/20' : ''}`}>
                    <span className={`text-xs w-8 text-center shrink-0 ${isToday ? 'text-primary font-bold' : 'text-muted-foreground'}`}>
                      {isToday ? 'היום' : dayName}
                      <br />
                      <span className="text-[10px]">{dayNum}</span>
                    </span>
                    <div className="flex-1 h-6 bg-muted/50 rounded relative overflow-hidden">
                      {/* Target marker */}
                      <div
                        className="absolute top-0 bottom-0 w-0.5 bg-gray-300 z-10"
                        style={{ right: `${100 - targetPct}%` }}
                      />
                      {/* Bar */}
                      {day.calories > 0 && (
                        <div
                          className={`h-full rounded transition-all duration-300 ${isOver ? 'bg-red-400' : isToday ? 'bg-primary shadow-sm' : 'bg-primary'}`}
                          style={{ width: `${pct}%` }}
                        />
                      )}
                    </div>
                    <span className={`text-xs font-medium w-10 text-left shrink-0 ${isOver ? 'text-red-500' : isToday ? 'text-primary font-bold' : ''}`}>
                      {day.calories > 0 ? day.calories.toLocaleString() : '—'}
                    </span>
                  </div>
                )
              })}
            </div>
          )}

          {/* Legend */}
          <div className="mt-3 pt-3 border-t flex items-center justify-center gap-1 text-[10px] text-muted-foreground">
            <div className="w-0.5 h-3 bg-gray-300" />
            <span>קו היעד ({target.toLocaleString()} קל׳)</span>
          </div>
        </div>

        {daysWithData === 0 && !loading && (
          <div className="text-center py-4">
            <p className="text-4xl mb-2">📊</p>
            <p className="text-sm text-muted-foreground">
              עדיין אין נתונים. התחל לתעד ארוחות כדי לראות את ההתקדמות שלך!
            </p>
          </div>
        )}
      </div>
    </div>
  )
}
