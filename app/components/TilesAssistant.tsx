'use client'

import { useState, useRef, useEffect, useCallback } from 'react'
import {
  LANGUAGES,
  QUICK_QUESTIONS,
  GREETINGS,
  PLACEHOLDER,
  type Language,
  type Message,
} from '../lib/constants'
import { useSpeech } from '../hooks/useSpeech'

function TypingIndicator() {
  return (
    <div className="flex items-end gap-2 msg-enter">
      <div className="w-8 h-8 rounded-full flex items-center justify-center text-sm flex-shrink-0"
        style={{ background: 'var(--color-accent-light)', color: 'var(--color-accent)' }}>
        🏠
      </div>
      <div className="px-4 py-3 rounded-2xl rounded-bl-sm flex items-center gap-1"
        style={{ background: 'var(--color-bot-bubble)', border: '0.5px solid var(--color-border)' }}>
        <span className="typing-dot" />
        <span className="typing-dot" />
        <span className="typing-dot" />
      </div>
    </div>
  )
}

function ChatMessage({ msg }: { msg: Message }) {
  const isUser = msg.role === 'user'
  return (
    <div className={`flex items-end gap-2 msg-enter ${isUser ? 'flex-row-reverse' : ''}`}>
      {!isUser && (
        <div className="w-8 h-8 rounded-full flex items-center justify-center text-sm flex-shrink-0"
          style={{ background: 'var(--color-accent-light)', color: 'var(--color-accent)' }}>
          🏠
        </div>
      )}
      <div
        className="px-4 py-3 rounded-2xl font-indic max-w-[75%] text-sm leading-relaxed"
        style={{
          background: isUser ? 'var(--color-user-bubble)' : 'var(--color-bot-bubble)',
          color: isUser ? '#fff' : 'var(--color-text)',
          borderRadius: isUser ? '18px 18px 4px 18px' : '18px 18px 18px 4px',
          border: isUser ? 'none' : '0.5px solid var(--color-border)',
        }}
      >
        {msg.content}
      </div>
    </div>
  )
}

export default function TilesAssistant() {
  const [language, setLanguage] = useState<Language>('hi')
  const [messages, setMessages] = useState<Message[]>([
    { role: 'assistant', content: GREETINGS['hi'] },
  ])
  const [input, setInput] = useState('')
  const [loading, setLoading] = useState(false)
  const chatEndRef = useRef<HTMLDivElement>(null)
  const inputRef = useRef<HTMLInputElement>(null)

  const { speak, startRecording, stopRecording, isRecording } = useSpeech(language)

  useEffect(() => {
    chatEndRef.current?.scrollIntoView({ behavior: 'smooth' })
  }, [messages, loading])

  const handleLangChange = (lang: Language) => {
    setLanguage(lang)
    setMessages([{ role: 'assistant', content: GREETINGS[lang] }])
  }

  const sendMessage = useCallback(async (text: string) => {
    const trimmed = text.trim()
    if (!trimmed || loading) return

    const userMsg: Message = { role: 'user', content: trimmed }
    setMessages(prev => [...prev, userMsg])
    setInput('')
    setLoading(true)

    try {
      const history = messages.slice(-6).map(m => ({ role: m.role, content: m.content }))
      const res = await fetch('/api/chat', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ message: trimmed, language, history }),
      })
      const data = await res.json()
      if (data.reply) {
        const botMsg: Message = { role: 'assistant', content: data.reply }
        setMessages(prev => [...prev, botMsg])
        speak(data.reply)
      }
    } catch {
      setMessages(prev => [...prev, {
        role: 'assistant',
        content: language === 'hi' ? 'माफ़ करें, कुछ गड़बड़ हो गई। दोबारा कोशिश करें।'
          : language === 'mr' ? 'माफ करा, काहीतरी चूक झाली. पुन्हा प्रयत्न करा.'
          : 'Sorry, something went wrong. Please try again.',
      }])
    } finally {
      setLoading(false)
      inputRef.current?.focus()
    }
  }, [language, loading, messages, speak])

  const handleMic = () => {
    if (isRecording) {
      stopRecording()
      return
    }
    startRecording(
      (text) => { setInput(text); sendMessage(text) },
      () => setMessages(prev => [...prev, {
        role: 'assistant',
        content: language === 'hi' ? 'आवाज़ नहीं पहचानी गई। कृपया टाइप करें।'
          : language === 'mr' ? 'आवाज ओळखली नाही. कृपया टाइप करा.'
          : 'Voice not recognized. Please type instead.',
      }])
    )
  }

  return (
    <div className="min-h-screen flex items-center justify-center p-4"
      style={{ background: 'var(--color-bg)' }}>
      <div className="w-full max-w-lg flex flex-col"
        style={{ height: '90vh', maxHeight: '700px' }}>

        {/* Header */}
        <div className="flex items-center gap-3 px-5 py-4 rounded-t-2xl"
          style={{ background: 'var(--color-surface)', borderBottom: '0.5px solid var(--color-border)' }}>
          <div className="w-10 h-10 rounded-xl flex items-center justify-center text-xl"
            style={{ background: 'var(--color-accent-light)' }}>
            🏠
          </div>
          <div className="flex-1">
            <div className="font-medium text-sm" style={{ color: 'var(--color-text)' }}>
              Tiles Assistant
            </div>
            <div className="text-xs" style={{ color: 'var(--color-text-muted)' }}>
              Hindi · Marathi · English
            </div>
          </div>
          <div className="flex items-center gap-1.5">
            <div className="w-2 h-2 rounded-full" style={{ background: '#639922' }} />
            <span className="text-xs" style={{ color: 'var(--color-text-muted)' }}>Online</span>
          </div>
        </div>

        {/* Language tabs */}
        <div className="flex gap-2 px-4 py-3"
          style={{ background: 'var(--color-surface)', borderBottom: '0.5px solid var(--color-border)' }}>
          {LANGUAGES.map(lang => (
            <button
              key={lang.code}
              onClick={() => handleLangChange(lang.code)}
              className="px-4 py-1.5 rounded-full text-sm transition-all font-indic"
              style={{
                background: language === lang.code ? 'var(--color-accent-light)' : 'transparent',
                color: language === lang.code ? 'var(--color-accent)' : 'var(--color-text-muted)',
                border: `0.5px solid ${language === lang.code ? 'var(--color-accent)' : 'var(--color-border)'}`,
                fontWeight: language === lang.code ? '500' : '400',
              }}
            >
              {lang.label}
            </button>
          ))}
        </div>

        {/* Chat messages */}
        <div className="flex-1 overflow-y-auto p-4 flex flex-col gap-3"
          style={{ background: 'var(--color-surface-2)' }}>
          {messages.map((msg, i) => (
            <ChatMessage key={i} msg={msg} />
          ))}
          {loading && <TypingIndicator />}
          <div ref={chatEndRef} />
        </div>

        {/* Quick questions */}
        <div className="px-4 py-2 flex gap-2 overflow-x-auto"
          style={{ background: 'var(--color-surface)', borderTop: '0.5px solid var(--color-border)' }}>
          {QUICK_QUESTIONS[language].map((q, i) => (
            <button
              key={i}
              onClick={() => sendMessage(q.text)}
              className="whitespace-nowrap px-3 py-1.5 rounded-full text-xs flex-shrink-0 transition-all font-indic"
              style={{
                background: 'var(--color-surface-2)',
                color: 'var(--color-text)',
                border: '0.5px solid var(--color-border)',
              }}
              disabled={loading}
            >
              {q.label}
            </button>
          ))}
        </div>

        {/* Input row */}
        <div className="flex items-center gap-2 px-4 py-3 rounded-b-2xl"
          style={{ background: 'var(--color-surface)', borderTop: '0.5px solid var(--color-border)' }}>
          <button
            onClick={handleMic}
            className="w-10 h-10 rounded-full flex items-center justify-center text-base transition-all flex-shrink-0"
            style={{
              background: isRecording ? '#FCEBEB' : 'var(--color-surface-2)',
              border: `0.5px solid ${isRecording ? '#E24B4A' : 'var(--color-border)'}`,
              color: isRecording ? '#A32D2D' : 'var(--color-text-muted)',
            }}
            title="Voice input"
          >
            {isRecording ? '⏹' : '🎤'}
          </button>

          <input
            ref={inputRef}
            value={input}
            onChange={e => setInput(e.target.value)}
            onKeyDown={e => e.key === 'Enter' && !e.shiftKey && sendMessage(input)}
            placeholder={PLACEHOLDER[language]}
            disabled={loading}
            className="flex-1 px-4 py-2.5 rounded-full text-sm font-indic outline-none transition-all"
            style={{
              background: 'var(--color-surface-2)',
              border: '0.5px solid var(--color-border)',
              color: 'var(--color-text)',
            }}
          />

          <button
            onClick={() => sendMessage(input)}
            disabled={loading || !input.trim()}
            className="w-10 h-10 rounded-full flex items-center justify-center text-sm transition-all flex-shrink-0"
            style={{
              background: input.trim() && !loading ? 'var(--color-accent)' : 'var(--color-border)',
              color: '#fff',
              cursor: input.trim() && !loading ? 'pointer' : 'not-allowed',
            }}
          >
            ➤
          </button>
        </div>
      </div>
    </div>
  )
}
