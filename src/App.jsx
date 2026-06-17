import { useState, useCallback } from 'react'
import { AuthProvider, useAuth } from '@/lib/AuthContext'
import LoginScreen from '@/components/LoginScreen'
import HomePage from '@/components/HomePage'
import ChatPage from '@/components/ChatPage'
import PhotoAnalyzer from '@/components/PhotoAnalyzer'
import UserProfile from '@/components/UserProfile'
import CalorieCalculator from '@/components/CalorieCalculator'
import ProgressDashboard from '@/components/ProgressDashboard'
import WeightTracker from '@/components/WeightTracker'
import BottomNav from '@/components/BottomNav'
import Toast from '@/components/Toast'

function AppContent() {
  const { user, loading } = useAuth()
  const [view, setView] = useState('home')
  const [chatMode, setChatMode] = useState(null)
  const [chatContext, setChatContext] = useState(null)
  const [toast, setToast] = useState(null)

  const showToast = useCallback((message) => setToast(message), [])
  const hideToast = useCallback(() => setToast(null), [])

  if (loading) {
    return (
      <div className="flex items-center justify-center h-screen">
        <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary" />
      </div>
    )
  }

  if (!user) return <LoginScreen />

  const openChat = (mode, context) => {
    setChatMode(mode)
    setChatContext(context || null)
    setView('chat')
  }

  const goHome = () => {
    setView('home')
    setChatMode(null)
    setChatContext(null)
  }

  const handleNav = (key) => {
    setChatMode(null)
    setChatContext(null)
    setView(key)
  }

  const handleContinueToChat = (context, imageDataUrl) => {
    openChat('chat', { systemContext: context, imageDataUrl })
  }

  const showBottomNav = !['chat', 'photo', 'calories', 'weight'].includes(view)
  const activeTab = view === 'home' ? 'home' : view === 'profile' ? 'profile' : view === 'progress' ? 'progress' : null

  const content = (() => {
    switch (view) {
      case 'photo':
        return <PhotoAnalyzer onBack={goHome} onContinueToChat={handleContinueToChat} showToast={showToast} />
      case 'chat':
        return <ChatPage onBack={goHome} mode={chatMode} showToast={showToast} initialContext={chatContext} />
      case 'profile':
        return <UserProfile showToast={showToast} onCalories={() => setView('calories')} onWeight={() => setView('weight')} />
      case 'calories':
        return <CalorieCalculator onBack={() => setView('profile')} />
      case 'progress':
        return <ProgressDashboard />
      case 'weight':
        return <WeightTracker onBack={() => setView('profile')} />
      default:
        return (
          <HomePage
            onUploadPhoto={() => setView('photo')}
            onStartChat={() => openChat('chat')}
            onProfile={() => setView('profile')}
            showToast={showToast}
          />
        )
    }
  })()

  return (
    <>
      {content}
      {showBottomNav && <BottomNav active={activeTab} onNavigate={handleNav} />}
      {toast && <Toast message={toast} onDone={hideToast} />}
    </>
  )
}

export default function App() {
  return (
    <AuthProvider>
      <AppContent />
    </AuthProvider>
  )
}
