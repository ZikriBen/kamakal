import { useState, useEffect } from 'react'
import { useAuth } from '@/lib/AuthContext'
import { loadProfile } from '@/lib/store'
import { ArrowRight } from 'lucide-react'
import { validateHeight, validateWeight, validateAge } from '@/lib/validation'

const ACTIVITY_LABELS = {
  sedentary: 'יושבני (ללא פעילות)',
  light: 'קל (1-3 אימונים בשבוע)',
  moderate: 'בינוני (3-5 אימונים)',
  active: 'פעיל (6-7 אימונים)',
}

const ACTIVITY_FACTORS = { sedentary: 1.2, light: 1.375, moderate: 1.55, active: 1.725 }

export default function CalorieCalculator({ onBack }) {
  const { user } = useAuth()
  const [gender, setGender] = useState('')
  const [age, setAge] = useState('')
  const [height, setHeight] = useState('')
  const [weight, setWeight] = useState('')
  const [activity, setActivity] = useState('')
  const [goal, setGoal] = useState('maintain')
  const [result, setResult] = useState(null)

  useEffect(() => {
    loadProfile(user?.uid).then((p) => {
      if (p.gender) setGender(p.gender)
      if (p.age) setAge(p.age)
      if (p.height) setHeight(p.height)
      if (p.weight) setWeight(p.weight)
      if (p.activity) setActivity(p.activity)
      if (p.goal) setGoal(p.goal)
    })
  }, [user?.uid])

  const heightErr = validateHeight(height)
  const weightErr = validateWeight(weight)
  const ageErr = validateAge(age)

  const applyHeightSuggestion = () => {
    if (heightErr?.suggestion) setHeight(String(heightErr.suggestion))
  }

  const calculate = () => {
    if (heightErr || weightErr || ageErr) return
    const w = parseFloat(weight), h = parseFloat(height), a = parseFloat(age)
    if (!gender || !w || !h || !a || !activity) return

    const bmr = gender === 'male'
      ? 10 * w + 6.25 * h - 5 * a + 5
      : 10 * w + 6.25 * h - 5 * a - 161

    const tdee = Math.round(bmr * (ACTIVITY_FACTORS[activity] || 1.2))
    let recommended = tdee
    if (goal === 'lose') recommended = tdee - 500
    if (goal === 'gain') recommended = tdee + 500

    const protein = Math.round(recommended * 0.3 / 4)
    const carbs = Math.round(recommended * 0.4 / 4)
    const fat = Math.round(recommended * 0.3 / 9)

    setResult({ bmr: Math.round(bmr), tdee, recommended, protein, carbs, fat })
  }

  return (
    <div className="min-h-screen bg-gradient-to-b from-blue-50/80 to-white">
      <header className="flex items-center justify-between px-4 py-3 border-b bg-white/80 backdrop-blur-sm sticky top-0 z-10">
        <div />
        <h1 className="text-lg font-bold">מחשבון קלוריות יומי</h1>
        <button onClick={onBack} className="p-2 rounded-lg hover:bg-muted text-muted-foreground transition-colors" title="חזרה">
          <ArrowRight size={20} />
        </button>
      </header>

      <div className="px-5 py-6 max-w-md mx-auto space-y-5">
        <div className="text-center space-y-1">
          <p className="text-4xl">🔥</p>
          <p className="text-sm text-muted-foreground">חשב כמה קלוריות אתה צריך ביום</p>
        </div>

        <div className="space-y-4 bg-white rounded-2xl border p-5">
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-xs text-muted-foreground mb-1">מין</label>
              <select value={gender} onChange={(e) => setGender(e.target.value)}
                className="w-full px-3 py-2.5 rounded-xl border bg-muted/30 text-sm focus:outline-none focus:ring-2 focus:ring-primary/20">
                <option value="">בחר</option>
                <option value="male">זכר</option>
                <option value="female">נקבה</option>
              </select>
            </div>
            <div>
              <label className="block text-xs text-muted-foreground mb-1">גיל</label>
              <input type="number" value={age} onChange={(e) => setAge(e.target.value)} placeholder="30"
                className={`w-full px-3 py-2.5 rounded-xl border bg-muted/30 text-sm text-center focus:outline-none focus:ring-2 focus:ring-primary/20 ${ageErr ? 'border-red-400' : ''}`} />
              {ageErr && <p className="text-[10px] text-red-500 mt-0.5">{ageErr.error}</p>}
            </div>
            <div>
              <label className="block text-xs text-muted-foreground mb-1">גובה (ס״מ)</label>
              <input type="number" value={height} onChange={(e) => setHeight(e.target.value)} placeholder="170" step="any"
                className={`w-full px-3 py-2.5 rounded-xl border bg-muted/30 text-sm text-center focus:outline-none focus:ring-2 focus:ring-primary/20 ${heightErr ? 'border-red-400' : ''}`} />
              {heightErr && (
                <p className="text-[10px] text-red-500 mt-0.5">
                  {heightErr.error}
                  {heightErr.suggestion && <button onClick={applyHeightSuggestion} className="underline mr-1 font-medium">תקן</button>}
                </p>
              )}
            </div>
            <div>
              <label className="block text-xs text-muted-foreground mb-1">משקל (ק״ג)</label>
              <input type="number" value={weight} onChange={(e) => setWeight(e.target.value)} placeholder="70"
                className={`w-full px-3 py-2.5 rounded-xl border bg-muted/30 text-sm text-center focus:outline-none focus:ring-2 focus:ring-primary/20 ${weightErr ? 'border-red-400' : ''}`} />
              {weightErr && <p className="text-[10px] text-red-500 mt-0.5">{weightErr.error}</p>}
            </div>
          </div>

          <div>
            <label className="block text-xs text-muted-foreground mb-1">רמת פעילות</label>
            <select value={activity} onChange={(e) => setActivity(e.target.value)}
              className="w-full px-3 py-2.5 rounded-xl border bg-muted/30 text-sm focus:outline-none focus:ring-2 focus:ring-primary/20">
              <option value="">בחר</option>
              {Object.entries(ACTIVITY_LABELS).map(([k, v]) => <option key={k} value={k}>{v}</option>)}
            </select>
          </div>

          <div>
            <label className="block text-xs text-muted-foreground mb-1">מטרה</label>
            <div className="grid grid-cols-3 gap-2">
              {[
                { key: 'lose', label: 'ירידה', emoji: '📉' },
                { key: 'maintain', label: 'שמירה', emoji: '⚖️' },
                { key: 'gain', label: 'עלייה', emoji: '📈' },
              ].map((g) => (
                <button key={g.key} onClick={() => setGoal(g.key)}
                  className={`py-2.5 rounded-xl border text-sm transition-all ${goal === g.key ? 'border-primary bg-primary/5 text-primary font-semibold' : 'border-border hover:bg-muted'}`}>
                  <span className="text-lg">{g.emoji}</span>
                  <br />{g.label}
                </button>
              ))}
            </div>
          </div>

          <button onClick={calculate}
            disabled={!gender || !age || !height || !weight || !activity}
            className="w-full py-3 rounded-xl bg-primary text-primary-foreground font-semibold hover:bg-primary/90 transition-colors disabled:opacity-40">
            חשב
          </button>
        </div>

        {result && (
          <div className="space-y-3">
            <div className="bg-green-50 rounded-2xl p-5 text-center space-y-2">
              <p className="text-sm text-muted-foreground">צריכה יומית מומלצת</p>
              <p className="text-4xl font-bold text-green-600">{result.recommended.toLocaleString()}</p>
              <p className="text-sm text-green-600 font-medium">קלוריות ליום</p>
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div className="bg-white rounded-xl border p-4 text-center">
                <p className="text-xs text-muted-foreground mb-1">BMR</p>
                <p className="text-xl font-bold">{result.bmr.toLocaleString()}</p>
                <p className="text-xs text-muted-foreground">מטבוליזם בסיסי</p>
              </div>
              <div className="bg-white rounded-xl border p-4 text-center">
                <p className="text-xs text-muted-foreground mb-1">TDEE</p>
                <p className="text-xl font-bold">{result.tdee.toLocaleString()}</p>
                <p className="text-xs text-muted-foreground">שריפה יומית כוללת</p>
              </div>
            </div>

            <div className="bg-white rounded-2xl border p-5 space-y-3">
              <h3 className="font-semibold text-center">חלוקת מאקרו מומלצת</h3>
              <div className="grid grid-cols-3 gap-3">
                <div className="text-center">
                  <div className="w-14 h-14 mx-auto rounded-full bg-red-100 flex items-center justify-center mb-1">
                    <span className="text-red-600 font-bold text-sm">{result.protein}g</span>
                  </div>
                  <p className="text-xs text-muted-foreground">חלבון</p>
                  <p className="text-xs font-medium">30%</p>
                </div>
                <div className="text-center">
                  <div className="w-14 h-14 mx-auto rounded-full bg-amber-100 flex items-center justify-center mb-1">
                    <span className="text-amber-600 font-bold text-sm">{result.carbs}g</span>
                  </div>
                  <p className="text-xs text-muted-foreground">פחמימות</p>
                  <p className="text-xs font-medium">40%</p>
                </div>
                <div className="text-center">
                  <div className="w-14 h-14 mx-auto rounded-full bg-blue-100 flex items-center justify-center mb-1">
                    <span className="text-blue-600 font-bold text-sm">{result.fat}g</span>
                  </div>
                  <p className="text-xs text-muted-foreground">שומן</p>
                  <p className="text-xs font-medium">30%</p>
                </div>
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  )
}
