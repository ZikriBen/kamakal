import { useState, useEffect } from 'react'
import { useAuth } from '@/lib/AuthContext'
import { loadProfile, saveProfile } from '@/lib/store'
import { Save, Flame, Scale, LogOut } from 'lucide-react'
import { validateHeight, validateWeight, validateAge } from '@/lib/validation'

export default function UserProfile({ showToast, onCalories, onWeight }) {
  const { user, logout } = useAuth()
  const [profile, setProfile] = useState({})
  const [saved, setSaved] = useState(false)
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    loadProfile(user?.uid).then((p) => {
      setProfile(p)
      setLoading(false)
    })
  }, [user?.uid])

  const update = (key, value) => {
    setProfile((prev) => ({ ...prev, [key]: value }))
    setSaved(false)
  }

  const heightErr = validateHeight(profile.height)
  const weightErr = validateWeight(profile.weight)
  const ageErr = validateAge(profile.age)
  const targetWeightErr = validateWeight(profile.targetWeight)

  const applyHeightSuggestion = () => {
    if (heightErr?.suggestion) update('height', String(heightErr.suggestion))
  }

  const save = async () => {
    await saveProfile(user?.uid, profile)
    setSaved(true)
    showToast?.('הפרופיל נשמר!')
    setTimeout(() => setSaved(false), 2000)
  }

  const { dailyCalories, tdee, bmr, bmi } = (() => {
    const { gender, age, weight, height, activity, goal } = profile
    if (!gender || !age || !weight || !height) return {}
    const w = parseFloat(weight), h = parseFloat(height), a = parseFloat(age)
    if (!w || !h || !a) return {}
    const b = gender === 'male' ? 10 * w + 6.25 * h - 5 * a + 5 : 10 * w + 6.25 * h - 5 * a - 161
    const factors = { sedentary: 1.2, light: 1.375, moderate: 1.55, active: 1.725 }
    const t = Math.round(b * (factors[activity] || 1.2))
    let target = t
    if (goal === 'lose') target = t - 500
    if (goal === 'gain') target = t + 500
    const bmiVal = h > 0 ? (w / ((h / 100) ** 2)).toFixed(1) : null
    return { dailyCalories: target, tdee: t, bmr: Math.round(b), bmi: bmiVal }
  })()

  const bmiCategory = bmi ? (
    bmi < 18.5 ? { label: 'תת משקל', color: 'text-blue-500' }
    : bmi < 25 ? { label: 'תקין', color: 'text-green-500' }
    : bmi < 30 ? { label: 'עודף משקל', color: 'text-orange-500' }
    : { label: 'השמנה', color: 'text-red-500' }
  ) : null

  if (loading) {
    return (
      <div className="flex items-center justify-center h-screen">
        <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary" />
      </div>
    )
  }

  return (
    <div className="min-h-screen bg-gradient-to-b from-orange-50/80 to-white pb-20">
      <div className="px-5 py-6 max-w-md mx-auto space-y-5">
        {/* Avatar & name */}
        <div className="text-center">
          {user.photoURL ? (
            <img
              src={user.photoURL}
              alt=""
              className="w-18 h-18 rounded-full mx-auto ring-4 ring-orange-100"
              referrerPolicy="no-referrer"
            />
          ) : (
            <div className="w-18 h-18 rounded-full mx-auto bg-primary/10 flex items-center justify-center text-primary font-bold text-2xl" style={{ width: 72, height: 72 }}>
              {(user.displayName || 'א')[0]}
            </div>
          )}
          <h2 className="mt-2 text-lg font-semibold">{user.displayName || 'אורח'}</h2>
          <p className="text-xs text-muted-foreground">{user.email}</p>
        </div>

        {/* Stats row */}
        {(dailyCalories || bmi) && (
          <div className="grid grid-cols-3 gap-2">
            {dailyCalories && (
              <div className="bg-green-50 rounded-xl p-3 text-center group relative">
                <p className="text-lg font-bold text-green-600">{dailyCalories.toLocaleString()}</p>
                <p className="text-[10px] text-muted-foreground">קלוריות/יום</p>
                <div className="absolute -top-10 left-1/2 -translate-x-1/2 bg-foreground text-white text-[10px] px-2 py-1 rounded-lg whitespace-nowrap opacity-0 group-hover:opacity-100 pointer-events-none transition-opacity">
                  כמות הקלוריות המומלצת לך ביום
                </div>
              </div>
            )}
            {bmi && (
              <div className="bg-white rounded-xl border p-3 text-center group relative">
                <p className={`text-lg font-bold ${bmiCategory?.color}`}>{bmi}</p>
                <p className="text-[10px] text-muted-foreground">BMI · {bmiCategory?.label}</p>
                <div className="absolute -top-10 left-1/2 -translate-x-1/2 bg-foreground text-white text-[10px] px-2 py-1 rounded-lg whitespace-nowrap opacity-0 group-hover:opacity-100 pointer-events-none transition-opacity">
                  מדד מסת הגוף — יחס משקל לגובה
                </div>
              </div>
            )}
            {tdee && (
              <div className="bg-white rounded-xl border p-3 text-center group relative">
                <p className="text-lg font-bold">{tdee.toLocaleString()}</p>
                <p className="text-[10px] text-muted-foreground">שריפה יומית</p>
                <div className="absolute -top-10 left-1/2 -translate-x-1/2 bg-foreground text-white text-[10px] px-2 py-1 rounded-lg whitespace-nowrap opacity-0 group-hover:opacity-100 pointer-events-none transition-opacity">
                  סה״כ קלוריות שהגוף שורף ביום
                </div>
              </div>
            )}
          </div>
        )}

        {/* Personal details form */}
        <div className="space-y-4 bg-white rounded-2xl border p-5">
          <h3 className="font-semibold text-foreground">פרטים אישיים</h3>

          <div>
            <label className="block text-xs text-muted-foreground mb-1">שם</label>
            <input
              type="text"
              value={profile.name || ''}
              onChange={(e) => update('name', e.target.value)}
              placeholder="איך קוראים לך?"
              className="w-full px-3 py-2.5 rounded-xl border bg-muted/30 text-sm text-right focus:outline-none focus:ring-2 focus:ring-primary/20"
            />
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-xs text-muted-foreground mb-1">מין</label>
              <select
                value={profile.gender || ''}
                onChange={(e) => update('gender', e.target.value)}
                className="w-full px-3 py-2.5 rounded-xl border bg-muted/30 text-sm focus:outline-none focus:ring-2 focus:ring-primary/20"
              >
                <option value="">בחר</option>
                <option value="male">זכר</option>
                <option value="female">נקבה</option>
              </select>
            </div>
            <div>
              <label className="block text-xs text-muted-foreground mb-1">גיל</label>
              <input
                type="number"
                value={profile.age || ''}
                onChange={(e) => update('age', e.target.value)}
                placeholder="30"
                className={`w-full px-3 py-2.5 rounded-xl border bg-muted/30 text-sm text-center focus:outline-none focus:ring-2 focus:ring-primary/20 ${ageErr ? 'border-red-400' : ''}`}
              />
              {ageErr && <p className="text-[10px] text-red-500 mt-0.5">{ageErr.error}</p>}
            </div>
            <div>
              <label className="block text-xs text-muted-foreground mb-1">גובה (ס״מ)</label>
              <input
                type="number"
                value={profile.height || ''}
                onChange={(e) => update('height', e.target.value)}
                placeholder="170"
                step="any"
                className={`w-full px-3 py-2.5 rounded-xl border bg-muted/30 text-sm text-center focus:outline-none focus:ring-2 focus:ring-primary/20 ${heightErr ? 'border-red-400' : ''}`}
              />
              {heightErr && (
                <p className="text-[10px] text-red-500 mt-0.5">
                  {heightErr.error}
                  {heightErr.suggestion && (
                    <button onClick={applyHeightSuggestion} className="underline mr-1 font-medium">תקן</button>
                  )}
                </p>
              )}
            </div>
            <div>
              <label className="block text-xs text-muted-foreground mb-1">משקל (ק״ג)</label>
              <input
                type="number"
                value={profile.weight || ''}
                onChange={(e) => update('weight', e.target.value)}
                placeholder="70"
                className={`w-full px-3 py-2.5 rounded-xl border bg-muted/30 text-sm text-center focus:outline-none focus:ring-2 focus:ring-primary/20 ${weightErr ? 'border-red-400' : ''}`}
              />
              {weightErr && <p className="text-[10px] text-red-500 mt-0.5">{weightErr.error}</p>}
            </div>
          </div>

          <div>
            <label className="block text-xs text-muted-foreground mb-1">רמת פעילות</label>
            <select
              value={profile.activity || ''}
              onChange={(e) => update('activity', e.target.value)}
              className="w-full px-3 py-2.5 rounded-xl border bg-muted/30 text-sm focus:outline-none focus:ring-2 focus:ring-primary/20"
            >
              <option value="">בחר</option>
              <option value="sedentary">יושבני (ללא פעילות)</option>
              <option value="light">קל (1-3 אימונים בשבוע)</option>
              <option value="moderate">בינוני (3-5 אימונים)</option>
              <option value="active">פעיל (6-7 אימונים)</option>
            </select>
          </div>

          <div>
            <label className="block text-xs text-muted-foreground mb-1">מטרה</label>
            <select
              value={profile.goal || ''}
              onChange={(e) => update('goal', e.target.value)}
              className="w-full px-3 py-2.5 rounded-xl border bg-muted/30 text-sm focus:outline-none focus:ring-2 focus:ring-primary/20"
            >
              <option value="">בחר</option>
              <option value="lose">ירידה במשקל (-500 קל׳)</option>
              <option value="maintain">שמירה על משקל</option>
              <option value="gain">עלייה במשקל (+500 קל׳)</option>
            </select>
          </div>

          <div>
            <label className="block text-xs text-muted-foreground mb-1">משקל יעד (ק״ג)</label>
            <input
              type="number"
              value={profile.targetWeight || ''}
              onChange={(e) => update('targetWeight', e.target.value)}
              placeholder="65"
              className={`w-full px-3 py-2.5 rounded-xl border bg-muted/30 text-sm text-center focus:outline-none focus:ring-2 focus:ring-primary/20 ${targetWeightErr ? 'border-red-400' : ''}`}
            />
            {targetWeightErr && <p className="text-[10px] text-red-500 mt-0.5">{targetWeightErr.error}</p>}
          </div>

          <button
            onClick={save}
            disabled={heightErr || weightErr || ageErr || targetWeightErr}
            className="w-full py-3 rounded-xl bg-primary text-primary-foreground font-semibold hover:bg-primary/90 transition-colors flex items-center justify-center gap-2 disabled:opacity-40"
          >
            <Save size={18} />
            {saved ? 'נשמר!' : 'שמור'}
          </button>
        </div>

        {/* Tools section */}
        <div className="space-y-2">
          <h3 className="font-semibold text-foreground text-sm px-1">כלים</h3>
          <div className="grid grid-cols-2 gap-3">
            <button
              onClick={onCalories}
              className="flex items-center gap-3 p-4 rounded-2xl bg-white border hover:shadow-md transition-all"
            >
              <div className="w-10 h-10 rounded-xl bg-red-100 text-red-600 flex items-center justify-center shrink-0">
                <Flame size={20} />
              </div>
              <div className="text-right">
                <p className="font-semibold text-sm">מחשבון קלוריות</p>
                <p className="text-[10px] text-muted-foreground">BMR, TDEE ומאקרו</p>
              </div>
            </button>
            <button
              onClick={onWeight}
              className="flex items-center gap-3 p-4 rounded-2xl bg-white border hover:shadow-md transition-all"
            >
              <div className="w-10 h-10 rounded-xl bg-pink-100 text-pink-600 flex items-center justify-center shrink-0">
                <Scale size={20} />
              </div>
              <div className="text-right">
                <p className="font-semibold text-sm">מעקב משקל</p>
                <p className="text-[10px] text-muted-foreground">רשום ועקוב</p>
              </div>
            </button>
          </div>
        </div>

        {/* Logout */}
        <button
          onClick={logout}
          className="w-full py-3 rounded-xl border text-muted-foreground hover:bg-muted/50 transition-colors text-sm flex items-center justify-center gap-2"
        >
          <LogOut size={16} />
          התנתק
        </button>
      </div>
    </div>
  )
}
