const apiKey = import.meta.env.VITE_FIREBASE_API_KEY

export const firebaseEnabled = Boolean(apiKey)

let auth = null
let googleProvider = null
let db = null

export async function initFirebase() {
  if (!firebaseEnabled) return
  const { initializeApp } = await import('firebase/app')
  const { getAuth, GoogleAuthProvider } = await import('firebase/auth')
  const { getFirestore } = await import('firebase/firestore')
  const app = initializeApp({
    apiKey,
    authDomain: import.meta.env.VITE_FIREBASE_AUTH_DOMAIN,
    projectId: import.meta.env.VITE_FIREBASE_PROJECT_ID,
  })
  auth = getAuth(app)
  googleProvider = new GoogleAuthProvider()
  db = getFirestore(app)
}

export { auth, googleProvider, db }
