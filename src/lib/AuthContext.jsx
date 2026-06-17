import { createContext, useContext, useEffect, useState } from 'react'
import { firebaseEnabled, initFirebase } from './firebase'
import { seedGuestData } from './store'

const AuthContext = createContext(null)

const GUEST_USER = { uid: 'guest', displayName: 'אורח', photoURL: null, email: 'guest@local', isGuest: true }

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null)
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    if (!firebaseEnabled) {
      setLoading(false)
      return
    }

    let unsubscribe = () => {}
    initFirebase().then(async () => {
      const { onAuthStateChanged } = await import('firebase/auth')
      const { auth: fbAuth } = await import('./firebase')
      unsubscribe = onAuthStateChanged(fbAuth, (u) => {
        setUser(u)
        setLoading(false)
      })
    })
    return () => unsubscribe()
  }, [])

  const loginWithGoogle = async () => {
    if (!firebaseEnabled) {
      setUser(GUEST_USER)
      return
    }
    const { signInWithPopup } = await import('firebase/auth')
    const { auth: fbAuth, googleProvider: gp } = await import('./firebase')
    return signInWithPopup(fbAuth, gp)
  }

  const loginAsGuest = () => {
    seedGuestData()
    setUser(GUEST_USER)
  }

  const logout = async () => {
    if (user?.isGuest) {
      setUser(null)
      return
    }
    const { signOut } = await import('firebase/auth')
    const { auth: fbAuth } = await import('./firebase')
    return signOut(fbAuth)
  }

  return (
    <AuthContext.Provider value={{ user, loading, loginWithGoogle, loginAsGuest, logout }}>
      {children}
    </AuthContext.Provider>
  )
}

export const useAuth = () => useContext(AuthContext)
