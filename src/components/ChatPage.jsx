import { useState, useRef, useEffect } from 'react'
import { useAuth } from '@/lib/AuthContext'
import { chatWithLLM, fileToDataUrl } from '@/api/client'
import { saveMeal } from '@/lib/store'
import { CHAT_SYSTEM_PROMPT } from '@/lib/system-prompt'
import SaveMealModal from './SaveMealModal'
import ReactMarkdown from 'react-markdown'
import remarkGfm from 'remark-gfm'
import { Send, ImagePlus, ArrowRight, BookmarkPlus } from 'lucide-react'

function extractCalorieInfo(text) {
  const nameMatch = text.match(/\*\*(.+?)\*\*/)
  const calMatch = text.match(/~?\s*(\d{2,5})\s*[-–]?\s*\d*\s*קלוריות/)
    || text.match(/סה"כ[:\s]*~?\s*(\d{2,5})/)
    || text.match(/(\d{2,5})\s*קלוריות/)
  return {
    name: nameMatch?.[1]?.replace(/[🍽️📊]/g, '').trim() || '',
    calories: calMatch ? parseInt(calMatch[1], 10) : '',
  }
}

export default function ChatPage({ onBack, mode, showToast, initialContext }) {
  const { user } = useAuth()
  const [messages, setMessages] = useState([])
  const [input, setInput] = useState('')
  const [imagePreview, setImagePreview] = useState(null)
  const [imageDataUrl, setImageDataUrl] = useState(null)
  const [loading, setLoading] = useState(false)
  const [saveModal, setSaveModal] = useState(null)
  const [contextInjected, setContextInjected] = useState(false)
  const messagesEndRef = useRef(null)
  const fileInputRef = useRef(null)
  const inputRef = useRef(null)

  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' })
  }, [messages])

  useEffect(() => {
    if (initialContext && !contextInjected) {
      setContextInjected(true)
      if (initialContext.systemContext) {
        setMessages([{
          role: 'assistant',
          text: 'הגעת מניתוח תמונה — אפשר לשאול אותי כל שאלה על המנה שנותחה, או על תזונה בכלל.'
        }])
      }
    }
  }, [initialContext, contextInjected])

  const handleImageSelect = async (e) => {
    const file = e.target.files?.[0]
    if (!file) return
    const dataUrl = await fileToDataUrl(file)
    setImagePreview(dataUrl)
    setImageDataUrl(dataUrl)
    inputRef.current?.focus()
  }

  const removeImage = () => {
    setImagePreview(null)
    setImageDataUrl(null)
    if (fileInputRef.current) fileInputRef.current.value = ''
  }

  const clearChat = () => {
    setMessages([])
    removeImage()
  }

  const handleSaveMeal = async (meal) => {
    await saveMeal(user?.uid, meal)
    setSaveModal(null)
    showToast?.('הארוחה נשמרה!')
  }

  const sendMessage = async () => {
    const text = input.trim()
    if (!text && !imageDataUrl) return

    const userMessage = { role: 'user', text, image: imagePreview }

    const userApiContent = []
    if (imageDataUrl) {
      userApiContent.push({ type: 'image_url', image_url: { url: imageDataUrl } })
    }
    userApiContent.push({ type: 'text', text: text || 'מה יש בתמונה הזו? כמה קלוריות?' })

    setMessages((prev) => [...prev, userMessage])
    setInput('')
    removeImage()
    setLoading(true)

    try {
      const systemContent = initialContext?.systemContext
        ? `${CHAT_SYSTEM_PROMPT}\n\nהקשר מניתוח תמונה קודם:\n${initialContext.systemContext}`
        : CHAT_SYSTEM_PROMPT

      const apiMessages = [
        { role: 'system', content: systemContent },
        ...messages.map((m) => ({
          role: m.role === 'user' ? 'user' : 'assistant',
          content: m.text,
        })),
        { role: 'user', content: userApiContent },
      ]

      const reply = await chatWithLLM(apiMessages)
      setMessages((prev) => [...prev, { role: 'assistant', text: reply }])
    } catch {
      setMessages((prev) => [
        ...prev,
        { role: 'assistant', text: 'שגיאה: לא הצלחתי לעבד את הבקשה. נסה שוב.' },
      ])
    } finally {
      setLoading(false)
    }
  }

  const handleKeyDown = (e) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault()
      sendMessage()
    }
  }

  const title = mode === 'photo' ? 'ניתוח תמונה' : 'שיחה על תזונה'

  return (
    <div className="flex flex-col h-screen bg-gradient-to-b from-green-50/30 to-white">
      <header className="flex items-center justify-between px-4 py-3 border-b bg-white/80 backdrop-blur-sm sticky top-0 z-10">
        <div className="w-8" />
        <h1 className="text-lg font-bold">{title}</h1>
        <button
          onClick={onBack}
          className="p-2 rounded-lg hover:bg-muted text-muted-foreground transition-colors"
          title="חזרה"
        >
          <ArrowRight size={20} />
        </button>
      </header>

      <div className="flex-1 overflow-y-auto px-4 py-6 space-y-4 max-w-2xl mx-auto w-full">
        {messages.length === 0 && (
          <div className="flex flex-col items-center justify-center h-full text-center space-y-4 text-muted-foreground">
            <div className="text-6xl">{mode === 'photo' ? '📸' : '💬'}</div>
            <p className="text-lg font-medium">
              {mode === 'photo' ? 'העלה תמונה של אוכל' : 'שאל אותי על תזונה'}
            </p>
            <p className="text-sm max-w-xs">
              {mode === 'photo'
                ? 'אני אנתח את התמונה ואגיד לך כמה קלוריות יש במנה'
                : 'אפשר לשאול על קלוריות, ערכים תזונתיים, דיאטות ועוד'}
            </p>
          </div>
        )}

        {messages.map((msg, i) => (
          <div
            key={i}
            className={`flex ${msg.role === 'user' ? 'justify-start' : 'justify-end'}`}
          >
            <div className="max-w-[85%]">
              <div
                className={`rounded-2xl px-4 py-3 ${
                  msg.role === 'user'
                    ? 'bg-primary text-primary-foreground rounded-br-md'
                    : 'bg-card border rounded-bl-md'
                }`}
              >
                {msg.image && (
                  <img
                    src={msg.image}
                    alt="uploaded food"
                    className="rounded-xl mb-2 max-h-48 object-cover"
                  />
                )}
                {msg.role === 'assistant' ? (
                  <div className="prose prose-sm max-w-none text-foreground [&_strong]:font-bold [&_p]:my-1">
                    <ReactMarkdown remarkPlugins={[remarkGfm]}>{msg.text}</ReactMarkdown>
                  </div>
                ) : (
                  msg.text && <p className="text-sm whitespace-pre-wrap">{msg.text}</p>
                )}
              </div>
              {msg.role === 'assistant' && msg.text && !msg.text.startsWith('שגיאה') && (
                <button
                  onClick={() => setSaveModal(extractCalorieInfo(msg.text))}
                  className="mt-2 flex items-center gap-1.5 text-xs font-medium text-primary bg-primary/10 hover:bg-primary/20 px-3 py-1.5 rounded-full transition-colors mr-auto"
                >
                  <BookmarkPlus size={14} />
                  הוסף לארוחות היום
                </button>
              )}
            </div>
          </div>
        ))}

        {loading && (
          <div className="flex justify-end">
            <div className="bg-card border rounded-2xl rounded-bl-md px-4 py-3">
              <div className="flex gap-1.5">
                <div className="w-2 h-2 rounded-full bg-muted-foreground animate-bounce" />
                <div className="w-2 h-2 rounded-full bg-muted-foreground animate-bounce [animation-delay:0.15s]" />
                <div className="w-2 h-2 rounded-full bg-muted-foreground animate-bounce [animation-delay:0.3s]" />
              </div>
            </div>
          </div>
        )}

        <div ref={messagesEndRef} />
      </div>

      {imagePreview && (
        <div className="px-4 pb-2">
          <div className="relative inline-block">
            <img
              src={imagePreview}
              alt="preview"
              className="h-20 rounded-lg border object-cover"
            />
            <button
              onClick={removeImage}
              className="absolute -top-2 -left-2 bg-destructive text-white rounded-full w-5 h-5 flex items-center justify-center text-xs"
            >
              ×
            </button>
          </div>
        </div>
      )}

      <div className="border-t bg-white px-4 py-3">
        <div className="flex items-end gap-2 max-w-2xl mx-auto">
          <input
            type="file"
            ref={fileInputRef}
            accept="image/*"
            capture="environment"
            className="hidden"
            onChange={handleImageSelect}
          />
          <button
            onClick={() => fileInputRef.current?.click()}
            className="p-2.5 rounded-xl bg-muted hover:bg-accent transition-colors flex-shrink-0"
            title="העלה תמונה"
          >
            <ImagePlus size={20} className="text-muted-foreground" />
          </button>

          <textarea
            ref={inputRef}
            value={input}
            onChange={(e) => setInput(e.target.value)}
            onKeyDown={handleKeyDown}
            placeholder="שאל על קלוריות או העלה תמונה..."
            rows={1}
            className="flex-1 resize-none rounded-xl border bg-muted/50 px-4 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-primary/20 placeholder:text-muted-foreground"
          />

          <button
            onClick={sendMessage}
            disabled={loading || (!input.trim() && !imageDataUrl)}
            className="p-2.5 rounded-xl bg-primary text-primary-foreground hover:bg-primary/90 transition-colors disabled:opacity-40 flex-shrink-0"
          >
            <Send size={20} />
          </button>
        </div>
      </div>

      {saveModal && (
        <SaveMealModal
          initialName={saveModal.name}
          initialCalories={saveModal.calories}
          onSave={handleSaveMeal}
          onClose={() => setSaveModal(null)}
        />
      )}
    </div>
  )
}
