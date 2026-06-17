import { firebaseEnabled } from './firebase'

const PROFILE_KEY = 'kamakal_profile'
const MEALS_KEY = 'kamakal_meals'
const WEIGHT_KEY = 'kamakal_weight'
const MOCK_SEEDED_KEY = 'kamakal_mock_seeded'

function isGuest(uid) {
  return !firebaseEnabled || !uid || uid === 'guest'
}

export function seedGuestData() { return seedMockData() }

function seedMockData() {
  if (localStorage.getItem(MOCK_SEEDED_KEY)) return

  const profile = {
    name: 'אורח', gender: 'male', age: '30', height: '170', weight: '75',
    activity: 'moderate', goal: 'lose', targetWeight: '65'
  }
  localStorage.setItem(PROFILE_KEY, JSON.stringify(profile))

  const today = new Date()
  const meals = []
  const mealTemplates = [
    { name: 'חביתה עם ירקות', calories: 320, type: 'breakfast' },
    { name: 'יוגורט עם גרנולה', calories: 250, type: 'breakfast' },
    { name: 'שקשוקה', calories: 380, type: 'breakfast' },
    { name: 'לחם עם אבוקדו', calories: 290, type: 'breakfast' },
    { name: 'סלט עם חזה עוף', calories: 420, type: 'lunch' },
    { name: 'פיתה עם פלאפל', calories: 550, type: 'lunch' },
    { name: 'פסטה ברוטב עגבניות', calories: 480, type: 'lunch' },
    { name: 'שווארמה בפיתה', calories: 620, type: 'lunch' },
    { name: 'סלמון עם אורז', calories: 450, type: 'dinner' },
    { name: 'מרק עדשים', calories: 350, type: 'dinner' },
    { name: 'חזה עוף בגריל', calories: 380, type: 'dinner' },
    { name: 'סטייק עם ירקות', calories: 520, type: 'dinner' },
    { name: 'תפוח', calories: 95, type: 'snack' },
    { name: 'חטיף אנרגיה', calories: 180, type: 'snack' },
    { name: 'קוטג׳ עם פירות', calories: 150, type: 'snack' },
  ]

  for (let i = 13; i >= 0; i--) {
    const d = new Date(today)
    d.setDate(d.getDate() - i)
    const dateStr = d.toISOString().split('T')[0]
    if (i === 8) continue

    const numMeals = i % 3 === 0 ? 2 : 3
    const dayMeals = []
    const types = ['breakfast', 'lunch', 'dinner']
    for (let j = 0; j < numMeals; j++) {
      const type = types[j]
      const options = mealTemplates.filter(m => m.type === type)
      const pick = options[(i + j) % options.length]
      dayMeals.push({
        id: `mock-${dateStr}-${j}`,
        name: pick.name, calories: pick.calories, type: pick.type,
        date: dateStr, timestamp: new Date(d.getTime() + (7 + j * 5) * 3600000).toISOString()
      })
    }
    if (i % 2 === 0) {
      const snacks = mealTemplates.filter(m => m.type === 'snack')
      const snack = snacks[i % snacks.length]
      dayMeals.push({
        id: `mock-${dateStr}-snack`,
        name: snack.name, calories: snack.calories, type: 'snack',
        date: dateStr, timestamp: new Date(d.getTime() + 15 * 3600000).toISOString()
      })
    }
    meals.push(...dayMeals)
  }
  localStorage.setItem(MEALS_KEY, JSON.stringify(meals))

  const weights = []
  for (let i = 13; i >= 0; i--) {
    const d = new Date(today)
    d.setDate(d.getDate() - i)
    if (i % 2 !== 0 && i !== 0) continue
    weights.push({
      date: d.toISOString().split('T')[0],
      weight: (76.2 - (13 - i) * 0.15 + (i % 3 === 0 ? 0.3 : -0.1)).toFixed(1)
    })
  }
  localStorage.setItem(WEIGHT_KEY, JSON.stringify(weights))

  localStorage.setItem(MOCK_SEEDED_KEY, '1')
}

async function getFirestoreModules() {
  const { db } = await import('./firebase')
  const { doc, getDoc, setDoc, collection, addDoc, query, where, orderBy, getDocs, deleteDoc } = await import('firebase/firestore')
  return { db, doc, getDoc, setDoc, collection, addDoc, query, where, orderBy, getDocs, deleteDoc }
}

// --- Profile ---

export async function loadProfile(uid) {
  if (isGuest(uid)) {
    try { return JSON.parse(localStorage.getItem(PROFILE_KEY)) || {} } catch { return {} }
  }
  const { db, doc, getDoc } = await getFirestoreModules()
  const snap = await getDoc(doc(db, 'users', uid, 'data', 'profile'))
  return snap.exists() ? snap.data() : {}
}

export async function saveProfile(uid, profile) {
  if (isGuest(uid)) {
    localStorage.setItem(PROFILE_KEY, JSON.stringify(profile))
    return
  }
  const { db, doc, setDoc } = await getFirestoreModules()
  await setDoc(doc(db, 'users', uid, 'data', 'profile'), profile, { merge: true })
}

// --- Meals ---

export async function saveMeal(uid, meal) {
  const mealWithTime = { ...meal, timestamp: new Date().toISOString() }
  if (isGuest(uid)) {
    const meals = JSON.parse(localStorage.getItem(MEALS_KEY) || '[]')
    mealWithTime.id = Date.now().toString()
    meals.push(mealWithTime)
    localStorage.setItem(MEALS_KEY, JSON.stringify(meals))
    return
  }
  const { db, collection, addDoc } = await getFirestoreModules()
  return addDoc(collection(db, 'users', uid, 'meals'), mealWithTime)
}

export async function getMealsByDate(uid, date) {
  if (isGuest(uid)) {
    const meals = JSON.parse(localStorage.getItem(MEALS_KEY) || '[]')
    return meals.filter((m) => m.date === date).sort((a, b) => a.timestamp?.localeCompare(b.timestamp))
  }
  const { db, collection, query, where, orderBy, getDocs } = await getFirestoreModules()
  const q = query(
    collection(db, 'users', uid, 'meals'),
    where('date', '==', date),
    orderBy('timestamp', 'asc')
  )
  const snap = await getDocs(q)
  return snap.docs.map((d) => ({ id: d.id, ...d.data() }))
}

export async function getMealsInRange(uid, startDate, endDate) {
  if (isGuest(uid)) {
    const meals = JSON.parse(localStorage.getItem(MEALS_KEY) || '[]')
    return meals.filter((m) => m.date >= startDate && m.date <= endDate).sort((a, b) => a.date?.localeCompare(b.date))
  }
  const { db, collection, query, where, orderBy, getDocs } = await getFirestoreModules()
  const q = query(
    collection(db, 'users', uid, 'meals'),
    where('date', '>=', startDate),
    where('date', '<=', endDate),
    orderBy('date', 'asc')
  )
  const snap = await getDocs(q)
  return snap.docs.map((d) => ({ id: d.id, ...d.data() }))
}

export async function deleteMeal(uid, mealId) {
  if (isGuest(uid)) {
    const meals = JSON.parse(localStorage.getItem(MEALS_KEY) || '[]')
    localStorage.setItem(MEALS_KEY, JSON.stringify(meals.filter((m) => m.id !== mealId)))
    return
  }
  const { db, doc, deleteDoc } = await getFirestoreModules()
  await deleteDoc(doc(db, 'users', uid, 'meals', mealId))
}

// --- Weight ---

export async function saveWeight(uid, entry) {
  if (isGuest(uid)) {
    const weights = JSON.parse(localStorage.getItem(WEIGHT_KEY) || '[]')
    const idx = weights.findIndex((w) => w.date === entry.date)
    if (idx >= 0) weights[idx] = entry; else weights.push(entry)
    localStorage.setItem(WEIGHT_KEY, JSON.stringify(weights))
    return
  }
  const { db, doc, setDoc } = await getFirestoreModules()
  await setDoc(doc(db, 'users', uid, 'weight', entry.date), entry)
}

export async function getWeightHistory(uid, limit = 90) {
  if (isGuest(uid)) {
    const weights = JSON.parse(localStorage.getItem(WEIGHT_KEY) || '[]')
    return weights.sort((a, b) => b.date.localeCompare(a.date)).slice(0, limit).reverse()
  }
  const { db, collection, query, orderBy, getDocs } = await getFirestoreModules()
  const q = query(
    collection(db, 'users', uid, 'weight'),
    orderBy('date', 'desc')
  )
  const snap = await getDocs(q)
  return snap.docs.map((d) => d.data()).slice(0, limit).reverse()
}
