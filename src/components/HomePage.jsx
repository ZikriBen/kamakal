import { useState, useEffect } from 'react'
import { useAuth } from '@/lib/AuthContext'
import { loadProfile, saveMeal } from '@/lib/store'
import { Camera, MessageCircle } from 'lucide-react'
import MyDayCard from './MyDayCard'
import ManualMealModal from './ManualMealModal'

function calcDailyTarget(profile) {
  const { gender, age, weight, height, activity, goal } = profile || {}
  if (!gender || !age || !weight || !height) return null
  const w = parseFloat(weight), h = parseFloat(height), a = parseFloat(age)
  if (!w || !h || !a) return null
  const bmr = gender === 'male' ? 10 * w + 6.25 * h - 5 * a + 5 : 10 * w + 6.25 * h - 5 * a - 161
  const factors = { sedentary: 1.2, light: 1.375, moderate: 1.55, active: 1.725 }
  const tdee = Math.round(bmr * (factors[activity] || 1.2))
  if (goal === 'lose') return tdee - 500
  if (goal === 'gain') return tdee + 500
  return tdee
}

export default function HomePage({ onUploadPhoto, onStartChat, onProfile, showToast }) {
  const { user } = useAuth()
  const [dailyTarget, setDailyTarget] = useState(null)
  const [profileComplete, setProfileComplete] = useState(true)
  const [showManualMeal, setShowManualMeal] = useState(false)
  const [refreshKey, setRefreshKey] = useState(0)
  const [userName, setUserName] = useState('')

  useEffect(() => {
    loadProfile(user?.uid).then((p) => {
      const { gender, age, weight, height, activity, name } = p || {}
      const complete = Boolean(gender && age && weight && height && activity)
      setProfileComplete(complete)
      setDailyTarget(complete ? calcDailyTarget(p) : null)
      setUserName(name || user?.displayName || '')
    })
  }, [user?.uid])

  const greeting = (() => {
    const hour = new Date().getHours()
    if (hour < 6) return 'לילה טוב'
    if (hour < 12) return 'בוקר טוב'
    if (hour < 17) return 'צהריים טובים'
    if (hour < 21) return 'ערב טוב'
    return 'לילה טוב'
  })()

  const handleManualSave = async (meal) => {
    await saveMeal(user?.uid, meal)
    setShowManualMeal(false)
    setRefreshKey((k) => k + 1)
    showToast?.('הארוחה נשמרה!')
  }

  return (
    <div className="min-h-screen bg-gradient-to-b from-green-50/80 to-white pb-20">
      {/* Header — centered avatar + greeting */}
      <header className="px-5 pt-8 pb-2 flex flex-col items-center">
        {user.photoURL ? (
          <img
            src={user.photoURL}
            alt=""
            className="w-16 h-16 rounded-full ring-4 ring-primary/15"
            referrerPolicy="no-referrer"
          />
        ) : (
          <div className="w-16 h-16 rounded-full bg-primary/10 flex items-center justify-center text-primary font-bold text-2xl">
            {(user.displayName || 'א')[0]}
          </div>
        )}
        <p className="mt-2 text-xl font-bold text-foreground">
          {greeting}{userName ? `, ${userName}` : ''} 👋
        </p>
      </header>

      <div className="px-5 max-w-lg mx-auto space-y-4">
        {/* My Day Card or Profile prompt */}
        {profileComplete ? (
          <MyDayCard
            key={refreshKey}
            dailyTarget={dailyTarget}
            onAddMeal={() => setShowManualMeal(true)}
          />
        ) : (
          <button
            onClick={onProfile}
            className="w-full bg-white rounded-2xl border shadow-sm p-4 text-center space-y-1.5 hover:shadow-md transition-all"
          >
            <p className="text-2xl">📋</p>
            <p className="font-semibold text-sm">השלם את הפרופיל שלך</p>
            <p className="text-xs text-muted-foreground">
              מלא פרטים אישיים כדי לקבל המלצת קלוריות יומית מותאמת אישית
            </p>
          </button>
        )}

        {/* Primary actions */}
        <div className="grid grid-cols-2 gap-3">
          <button
            onClick={onUploadPhoto}
            className="flex flex-col items-center text-center p-5 rounded-2xl bg-white border border-border/50 shadow-sm hover:shadow-md hover:-translate-y-0.5 transition-all active:scale-[0.98]"
          >
            <div className="w-12 h-12 rounded-xl bg-green-100 text-green-600 flex items-center justify-center mb-3">
              <Camera size={24} />
            </div>
            <h3 className="font-semibold text-foreground text-sm mb-1">צלם אוכל</h3>
            <p className="text-xs text-muted-foreground leading-relaxed">העלה תמונה וגלה כמה קלוריות</p>
          </button>
          <button
            onClick={onStartChat}
            className="flex flex-col items-center text-center p-5 rounded-2xl bg-white border border-border/50 shadow-sm hover:shadow-md hover:-translate-y-0.5 transition-all active:scale-[0.98]"
          >
            <div className="w-12 h-12 rounded-xl bg-blue-100 text-blue-600 flex items-center justify-center mb-3">
              <MessageCircle size={24} />
            </div>
            <h3 className="font-semibold text-foreground text-sm mb-1">שאל שאלה</h3>
            <p className="text-xs text-muted-foreground leading-relaxed">שוחח על תזונה וקלוריות</p>
          </button>
        </div>

        {/* Tip */}
        <div className="bg-primary/5 border border-primary/10 rounded-2xl p-3.5 text-center">
          <p className="text-xs text-muted-foreground">
            💡 <span className="font-medium text-foreground">טיפ:</span> צלם את האוכל לפני שאתה אוכל כדי לקבל הערכה מדויקת יותר
          </p>
        </div>

        {/* Logo watermark */}
        <div className="flex justify-center pt-4 pb-6 opacity-15">
          <img src="/new_logo.png" alt="כמהקל?" className="w-56 h-56 object-contain" />
        </div>
      </div>

      {showManualMeal && (
        <ManualMealModal
          onSave={handleManualSave}
          onClose={() => setShowManualMeal(false)}
        />
      )}
    </div>
  )
}
