import { useEffect } from 'react'
import { Check } from 'lucide-react'

export default function Toast({ message, onDone }) {
  useEffect(() => {
    const t = setTimeout(onDone, 2000)
    return () => clearTimeout(t)
  }, [onDone])

  return (
    <div className="fixed top-6 inset-x-0 z-[60] flex justify-center pointer-events-none animate-in fade-in slide-in-from-top-2">
      <div className="bg-foreground text-background px-4 py-2.5 rounded-full shadow-lg flex items-center gap-2 text-sm font-medium">
        <Check size={16} />
        {message}
      </div>
    </div>
  )
}
