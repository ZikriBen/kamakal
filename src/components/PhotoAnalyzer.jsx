import { useState, useRef, useEffect } from 'react'
import { useAuth } from '@/lib/AuthContext'
import { chatWithLLM, fileToDataUrl } from '@/api/client'
import { saveMeal } from '@/lib/store'
import { PHOTO_ANALYZE_PROMPT, PHOTO_CORRECTION_PROMPT } from '@/lib/system-prompt'
import { ArrowRight, Camera, Check, Pencil, Save, X, MessageCircle, RotateCcw } from 'lucide-react'

function parseAnalysis(text) {
  const match = text.match(/```json\s*([\s\S]*?)```/)
  if (!match) return null
  try {
    const data = JSON.parse(match[1])
    if (data.items && Array.isArray(data.items) && typeof data.total === 'number') return data
    return null
  } catch { return null }
}

export default function PhotoAnalyzer({ onBack, onContinueToChat, showToast }) {
  const { user } = useAuth()
  const fileInputRef = useRef(null)
  const [imagePreview, setImagePreview] = useState(null)
  const [imageDataUrl, setImageDataUrl] = useState(null)
  const [step, setStep] = useState('upload') // upload | loading | confirm | result | error
  const [analysis, setAnalysis] = useState(null)
  const [editText, setEditText] = useState('')
  const [isEditing, setIsEditing] = useState(false)
  const [loading, setLoading] = useState(false)
  const [rawResponse, setRawResponse] = useState('')

  // No auto-open — let user tap the button to avoid double-prompt in dev/StrictMode

  const handleImageSelect = async (e) => {
    const file = e.target.files?.[0]
    if (!file) return
    const dataUrl = await fileToDataUrl(file)
    setImagePreview(dataUrl)
    setImageDataUrl(dataUrl)
    analyzeImage(dataUrl)
  }

  const analyzeImage = async (dataUrl) => {
    setStep('loading')
    setLoading(true)
    try {
      const messages = [
        { role: 'system', content: PHOTO_ANALYZE_PROMPT },
        { role: 'user', content: [
          { type: 'image_url', image_url: { url: dataUrl } },
          { type: 'text', text: 'נתח את התמונה' }
        ]}
      ]
      const reply = await chatWithLLM(messages)
      setRawResponse(reply)
      const parsed = parseAnalysis(reply)
      if (parsed) {
        setAnalysis(parsed)
        setEditText(parsed.items.map(i => `${i.name} (${i.portion})`).join('\n'))
        setStep('confirm')
      } else {
        setStep('error')
      }
    } catch {
      setStep('error')
    } finally {
      setLoading(false)
    }
  }

  const handleCorrection = async () => {
    setIsEditing(false)
    setStep('loading')
    setLoading(true)
    try {
      const correctionPrompt = PHOTO_CORRECTION_PROMPT.replace('{correction}', editText)
      const messages = [
        { role: 'system', content: correctionPrompt },
        { role: 'user', content: [
          { type: 'image_url', image_url: { url: imageDataUrl } },
          { type: 'text', text: `התיקון שלי: ${editText}` }
        ]}
      ]
      const reply = await chatWithLLM(messages)
      setRawResponse(reply)
      const parsed = parseAnalysis(reply)
      if (parsed) {
        setAnalysis(parsed)
        setEditText(parsed.items.map(i => `${i.name} (${i.portion})`).join('\n'))
        setStep('confirm')
      } else {
        setStep('error')
      }
    } catch {
      setStep('error')
    } finally {
      setLoading(false)
    }
  }

  const handleApprove = () => {
    setStep('result')
  }

  const handleSave = async () => {
    if (!analysis) return
    const meal = {
      name: analysis.summary,
      calories: analysis.total,
      type: guessType(),
      date: new Date().toISOString().split('T')[0],
    }
    await saveMeal(user?.uid, meal)
    showToast?.('הארוחה נשמרה!')
    onBack()
  }

  const handleContinueToChat = () => {
    const context = analysis
      ? `המשתמש ניתח תמונת אוכל. הזיהוי: ${analysis.summary} (${analysis.total} קלוריות). פירוט: ${analysis.items.map(i => `${i.name} ${i.portion} ${i.calories} קל׳`).join(', ')}`
      : ''
    onContinueToChat?.(context, imageDataUrl)
  }

  const handleRetry = () => {
    setImagePreview(null)
    setImageDataUrl(null)
    setAnalysis(null)
    setStep('upload')
    setTimeout(() => fileInputRef.current?.click(), 100)
  }

  function guessType() {
    const hour = new Date().getHours()
    if (hour < 11) return 'breakfast'
    if (hour < 15) return 'lunch'
    if (hour < 20) return 'dinner'
    return 'snack'
  }

  return (
    <div className="flex flex-col h-screen bg-gradient-to-b from-green-50/80 to-white">
      <header className="flex items-center justify-between px-4 py-3 border-b bg-white/80 backdrop-blur-sm sticky top-0 z-10">
        <div className="w-8" />
        <h1 className="text-lg font-bold">ניתוח תמונה</h1>
        <button
          onClick={onBack}
          className="p-2 rounded-lg hover:bg-muted text-muted-foreground transition-colors"
        >
          <ArrowRight size={20} />
        </button>
      </header>

      <input
        type="file"
        ref={fileInputRef}
        accept="image/*"
        capture="environment"
        className="hidden"
        onChange={handleImageSelect}
      />

      <div className="flex-1 overflow-y-auto px-5 py-6 space-y-4 max-w-lg mx-auto w-full">
        {/* Upload state */}
        {step === 'upload' && (
          <div className="flex flex-col items-center justify-center h-full text-center space-y-6">
            <div className="w-24 h-24 rounded-full bg-primary/10 flex items-center justify-center">
              <Camera size={40} className="text-primary" />
            </div>
            <div className="space-y-2">
              <p className="text-lg font-semibold">צלם או העלה תמונה</p>
              <p className="text-sm text-muted-foreground max-w-xs">
                צלם את האוכל שלך ואני אזהה את המרכיבים ואחשב קלוריות
              </p>
            </div>
            <button
              onClick={() => fileInputRef.current?.click()}
              className="px-6 py-3 rounded-xl bg-primary text-primary-foreground font-semibold hover:bg-primary/90 transition-colors"
            >
              בחר תמונה
            </button>
          </div>
        )}

        {/* Loading state */}
        {step === 'loading' && (
          <div className="flex flex-col items-center justify-center h-full text-center space-y-6">
            {imagePreview && (
              <img src={imagePreview} alt="" className="w-48 h-48 rounded-2xl object-cover shadow-lg" />
            )}
            <div className="space-y-3">
              <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary mx-auto" />
              <p className="text-sm text-muted-foreground">מנתח את התמונה...</p>
            </div>
          </div>
        )}

        {/* Confirm identification */}
        {step === 'confirm' && analysis && (
          <>
            {imagePreview && (
              <img src={imagePreview} alt="" className="w-full max-h-56 rounded-2xl object-cover shadow-sm" />
            )}

            <div className="bg-white rounded-2xl border shadow-sm p-4 space-y-3">
              <div className="flex items-center justify-between">
                <button
                  onClick={() => setIsEditing(!isEditing)}
                  className="text-xs text-primary flex items-center gap-1 hover:underline"
                >
                  <Pencil size={12} />
                  {isEditing ? 'בטל עריכה' : 'תקן זיהוי'}
                </button>
                <h3 className="font-semibold">זיהיתי:</h3>
              </div>

              {isEditing ? (
                <div className="space-y-3">
                  <textarea
                    value={editText}
                    onChange={(e) => setEditText(e.target.value)}
                    rows={analysis.items.length + 1}
                    className="w-full px-3 py-2.5 rounded-xl border bg-muted/30 text-sm text-right focus:outline-none focus:ring-2 focus:ring-primary/20 resize-none"
                    placeholder="תקן את הזיהוי — פריט אחד בכל שורה"
                    dir="rtl"
                  />
                  <button
                    onClick={handleCorrection}
                    className="w-full py-2.5 rounded-xl bg-primary text-primary-foreground font-semibold hover:bg-primary/90 transition-colors text-sm"
                  >
                    נתח מחדש עם התיקון
                  </button>
                </div>
              ) : (
                <>
                  <div className="divide-y">
                    {analysis.items.map((item, i) => (
                      <div key={i} className="flex items-center justify-between py-2.5">
                        <span className="text-sm text-muted-foreground">{item.calories} קל׳</span>
                        <div className="text-right">
                          <p className="text-sm font-medium">{item.name}</p>
                          <p className="text-xs text-muted-foreground">{item.portion}</p>
                        </div>
                      </div>
                    ))}
                  </div>

                  <div className="flex items-center justify-between pt-2 border-t">
                    <span className="text-lg font-bold text-primary">{analysis.total.toLocaleString()} קל׳</span>
                    <span className="text-sm font-semibold">סה״כ</span>
                  </div>

                  <p className="text-xs text-muted-foreground text-center">
                    הזיהוי נכון? לחץ אישור, או תקן אם צריך
                  </p>

                  <button
                    onClick={handleApprove}
                    className="w-full py-3 rounded-xl bg-primary text-primary-foreground font-semibold hover:bg-primary/90 transition-colors flex items-center justify-center gap-2"
                  >
                    <Check size={18} />
                    אישור
                  </button>
                </>
              )}
            </div>
          </>
        )}

        {/* Final result with action buttons */}
        {step === 'result' && analysis && (
          <>
            {imagePreview && (
              <img src={imagePreview} alt="" className="w-full max-h-56 rounded-2xl object-cover shadow-sm" />
            )}

            <div className="bg-white rounded-2xl border shadow-sm p-4 space-y-3">
              <h3 className="font-semibold text-center">{analysis.summary}</h3>

              <div className="divide-y">
                {analysis.items.map((item, i) => (
                  <div key={i} className="flex items-center justify-between py-2.5">
                    <span className="text-sm font-medium text-primary">{item.calories} קל׳</span>
                    <div className="text-right">
                      <p className="text-sm font-medium">{item.name}</p>
                      <p className="text-xs text-muted-foreground">{item.portion}</p>
                    </div>
                  </div>
                ))}
              </div>

              <div className="flex items-center justify-between pt-2 border-t">
                <span className="text-xl font-bold text-primary">{analysis.total.toLocaleString()} קל׳</span>
                <span className="font-semibold">סה״כ</span>
              </div>
            </div>

            {/* Action buttons */}
            <div className="space-y-2">
              <button
                onClick={handleSave}
                className="w-full py-3 rounded-xl bg-primary text-primary-foreground font-semibold hover:bg-primary/90 transition-colors flex items-center justify-center gap-2"
              >
                <Save size={18} />
                שמור כארוחה
              </button>
              <div className="grid grid-cols-2 gap-2">
                <button
                  onClick={handleContinueToChat}
                  className="py-3 rounded-xl border font-medium hover:bg-muted/50 transition-colors flex items-center justify-center gap-2 text-sm"
                >
                  <MessageCircle size={16} />
                  המשך לצ׳אט
                </button>
                <button
                  onClick={onBack}
                  className="py-3 rounded-xl border text-muted-foreground font-medium hover:bg-muted/50 transition-colors flex items-center justify-center gap-2 text-sm"
                >
                  <X size={16} />
                  בטל
                </button>
              </div>
            </div>
          </>
        )}

        {/* Error state */}
        {step === 'error' && (
          <div className="flex flex-col items-center justify-center h-full text-center space-y-4">
            {imagePreview && (
              <img src={imagePreview} alt="" className="w-48 h-48 rounded-2xl object-cover shadow-lg opacity-60" />
            )}
            <p className="text-lg font-semibold">לא הצלחתי לנתח</p>
            <p className="text-sm text-muted-foreground max-w-xs">
              נסה שוב עם תמונה ברורה יותר, או עבור לצ׳אט ושאל ישירות
            </p>
            <div className="flex gap-3">
              <button
                onClick={handleRetry}
                className="px-5 py-2.5 rounded-xl bg-primary text-primary-foreground font-medium hover:bg-primary/90 transition-colors flex items-center gap-2 text-sm"
              >
                <RotateCcw size={16} />
                נסה שוב
              </button>
              <button
                onClick={() => onContinueToChat?.('', imageDataUrl)}
                className="px-5 py-2.5 rounded-xl border font-medium hover:bg-muted/50 transition-colors flex items-center gap-2 text-sm"
              >
                <MessageCircle size={16} />
                עבור לצ׳אט
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  )
}
