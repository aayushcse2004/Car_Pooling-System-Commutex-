import { useState, useEffect, useRef } from 'react'
import { MessageSquare, Send, X, RefreshCw, ShieldCheck } from 'lucide-react'
import type { ChatMessage } from '../types'
import { api } from '../services/api'
import { useAuth } from '../context/AuthContext'

interface ChatModalProps {
  bookingId: string
  driverName?: string
  passengerName?: string
  onClose: () => void
}

const quickTemplates = [
  'I have reached the pickup location.',
  'Arriving in about 5 minutes.',
  'Waiting near the main entrance shelter.',
  'Thanks! See you shortly.',
]

export function ChatModal({ bookingId, driverName = 'Driver', onClose }: ChatModalProps) {
  const { user } = useAuth()
  const [messages, setMessages] = useState<ChatMessage[]>([])
  const [inputText, setInputText] = useState('')
  const [loading, setLoading] = useState(true)
  const [sending, setSending] = useState(false)
  const messagesEndRef = useRef<HTMLDivElement>(null)

  const loadMessages = async () => {
    try {
      const res = await api.getMessages(bookingId)
      if (res.success && Array.isArray(res.messages)) {
        setMessages(res.messages)
      }
    } catch {
      // Fallback
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    void loadMessages()
    const interval = setInterval(() => {
      void loadMessages()
    }, 6000)
    return () => clearInterval(interval)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [bookingId])

  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' })
  }, [messages])

  const handleSend = async (textToSend?: string) => {
    const text = (textToSend || inputText).trim()
    if (!text || sending) return
    setSending(true)
    try {
      const res = await api.sendMessage(bookingId, text)
      if (res.success && res.message) {
        setMessages((prev) => [...prev, res.message])
        if (!textToSend) setInputText('')
      }
    } catch {
      // Error
    } finally {
      setSending(false)
    }
  }

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/80 backdrop-blur-sm">
      <div className="relative w-full max-w-lg bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-3xl shadow-2xl overflow-hidden flex flex-col h-[560px] animate-in fade-in zoom-in-95 duration-200">
        {/* Header */}
        <div className="p-4 bg-slate-900 text-white flex items-center justify-between border-b border-slate-800">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-emerald-600/30 text-emerald-400 font-bold flex items-center justify-center">
              <MessageSquare className="w-5 h-5" />
            </div>
            <div>
              <div className="flex items-center gap-1.5">
                <h3 className="text-sm font-bold">{driverName}</h3>
                <span title="Verified Commuter">
                  <ShieldCheck className="w-3.5 h-3.5 text-emerald-400" />
                </span>
              </div>
              <p className="text-[11px] text-slate-400">
                In-Trip Coordination • Booking: <span className="font-mono">{bookingId.slice(0, 8)}</span>
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-1.5 rounded-full hover:bg-slate-800 text-slate-400 hover:text-white transition-colors"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Message Stream */}
        <div className="flex-1 p-4 overflow-y-auto space-y-3 bg-slate-50 dark:bg-slate-950/50">
          {loading ? (
            <div className="text-center py-12 text-xs text-slate-400">
              <RefreshCw className="w-5 h-5 animate-spin mx-auto mb-2 text-emerald-500" />
              Loading trip chat...
            </div>
          ) : messages.length === 0 ? (
            <div className="text-center py-12 text-xs text-slate-400 space-y-1">
              <p className="font-semibold text-slate-600 dark:text-slate-300">No messages yet</p>
              <p>Coordinate your pickup spot, landmark, or departure time here.</p>
            </div>
          ) : (
            messages.map((m) => {
              const isMe = m.senderId === user?.id || m.senderRole === user?.role
              return (
                <div
                  key={m.id}
                  className={`flex flex-col ${isMe ? 'items-end' : 'items-start'} space-y-1`}
                >
                  <span className="text-[10px] text-slate-400 px-1 font-medium">
                    {m.senderName} ({m.senderRole})
                  </span>
                  <div
                    className={`max-w-xs sm:max-w-sm px-3.5 py-2.5 rounded-2xl text-xs leading-relaxed ${
                      isMe
                        ? 'bg-emerald-600 text-white rounded-br-none shadow-sm'
                        : 'bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-slate-800 dark:text-slate-200 rounded-bl-none shadow-sm'
                    }`}
                  >
                    {m.message}
                  </div>
                  <span className="text-[9px] text-slate-400 px-1">
                    {new Date(m.createdAt).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                  </span>
                </div>
              )
            })
          )}
          <div ref={messagesEndRef} />
        </div>

        {/* Quick Template Chips */}
        <div className="p-2 bg-white dark:bg-slate-900 border-t border-slate-100 dark:border-slate-800 flex items-center gap-1.5 overflow-x-auto text-[11px]">
          {quickTemplates.map((t) => (
            <button
              key={t}
              type="button"
              onClick={() => void handleSend(t)}
              className="px-2.5 py-1 rounded-full border border-slate-200 dark:border-slate-700 hover:bg-slate-50 dark:hover:bg-slate-800 text-slate-600 dark:text-slate-300 whitespace-nowrap transition-colors"
            >
              {t}
            </button>
          ))}
        </div>

        {/* Input Bar */}
        <form
          onSubmit={(e) => {
            e.preventDefault()
            void handleSend()
          }}
          className="p-3 bg-white dark:bg-slate-900 border-t border-slate-200 dark:border-slate-800 flex items-center gap-2"
        >
          <input
            type="text"
            placeholder="Type a message to your co-rider..."
            value={inputText}
            onChange={(e) => setInputText(e.target.value)}
            className="flex-1 px-3.5 py-2 text-xs rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-slate-900 dark:text-white focus:outline-none"
          />
          <button
            type="submit"
            disabled={!inputText.trim() || sending}
            className="p-2 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white transition-colors disabled:opacity-40"
          >
            <Send className="w-4 h-4" />
          </button>
        </form>
      </div>
    </div>
  )
}
