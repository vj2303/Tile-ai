'use client'

import { useState, useRef, useEffect, useCallback } from 'react'
import { motion, AnimatePresence } from 'motion/react'
import { Language, greetings, quickQuestions, langLabels } from '@/lib/config'

interface Message {
  role: 'user' | 'assistant'
  content: string
  images?: string[]
}

export default function TilesAssistant() {
  const [lang, setLang] = useState<Language>('hi')
  const [messages, setMessages] = useState<Message[]>([])
  const [input, setInput] = useState('')
  const [selectedImages, setSelectedImages] = useState<string[]>([])
  const [loading, setLoading] = useState(false)
  const [isListening, setIsListening] = useState(false)
  const [showVoiceModal, setShowVoiceModal] = useState(false)
  const [voiceTranscript, setVoiceTranscript] = useState('')
  const chatEndRef = useRef<HTMLDivElement>(null)
  const inputRef = useRef<HTMLInputElement>(null)
  const fileInputRef = useRef<HTMLInputElement>(null)
  const recognitionRef = useRef<any>(null)

  // Init chat with greeting
  useEffect(() => {
    setMessages([{ role: 'assistant', content: greetings[lang] }])
  }, [lang])

  useEffect(() => {
    chatEndRef.current?.scrollIntoView({ behavior: 'smooth' })
  }, [messages, loading])

  const speakText = useCallback((text: string) => {
    if (!text?.trim() || !window.speechSynthesis) return
    // Don't speak filenames or data URLs (e.g. when image is uploaded)
    const trimmed = text.trim()
    if (trimmed.startsWith('data:') || /^[\w.-]+\.(jpg|jpeg|png|gif|webp)$/i.test(trimmed)) return
    window.speechSynthesis.cancel()
    const utt = new SpeechSynthesisUtterance(trimmed)
    utt.lang = lang === 'hi' ? 'hi-IN' : lang === 'mr' ? 'mr-IN' : 'en-IN'
    utt.rate = 1.25
    window.speechSynthesis.speak(utt)
  }, [lang])

  const sendMessage = useCallback(async (text: string, imagesToSend?: string[]) => {
    if ((!text.trim() && !(imagesToSend?.length)) || loading) return
    const content = text.trim() || (lang === 'hi' ? 'इस छवि के बारे में बताएं' : lang === 'mr' ? 'या प्रतिमा बद्दल सांगा' : 'Tell me about this image')
    setInput('')
    setSelectedImages([])

    const userMsg: Message = { role: 'user', content, images: imagesToSend }
    const updatedMessages = [...messages, userMsg]
    setMessages(updatedMessages)
    setLoading(true)

    try {
      const res = await fetch('/api/chat', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          messages: updatedMessages,
          language: lang,
          images: imagesToSend,
        }),
      })

      const data = await res.json()
      if (data.error) throw new Error(data.error)

      const botMsg: Message = { role: 'assistant', content: data.reply }
      setMessages(prev => [...prev, botMsg])

      // Speak the reply (skip if it looks like a filename or data URL)
      speakText(data.reply)
    } catch (err: any) {
      setMessages(prev => [
        ...prev,
        { role: 'assistant', content: '⚠️ Error: ' + (err.message || 'Something went wrong. Please try again.') },
      ])
    } finally {
      setLoading(false)
      inputRef.current?.focus()
    }
  }, [messages, lang, loading, speakText])

  const handleImageSelect = (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = e.target.files
    if (!files?.length) return
    const maxImages = 4
    const maxSize = 4 * 1024 * 1024 // 4MB
    const allowed = ['image/jpeg', 'image/png', 'image/webp', 'image/gif']
    const toRead: File[] = []
    for (let i = 0; i < Math.min(files.length, maxImages - selectedImages.length); i++) {
      const file = files[i]
      if (allowed.includes(file.type) && file.size <= maxSize) toRead.push(file)
    }
    Promise.all(
      toRead.map(
        file =>
          new Promise<string>(resolve => {
            const reader = new FileReader()
            reader.onload = () => resolve(reader.result as string)
            reader.readAsDataURL(file)
          })
      )
    ).then(results => {
      setSelectedImages(prev => [...prev, ...results].slice(0, maxImages))
    })
    e.target.value = ''
  }

  const removeImage = (index: number) => {
    setSelectedImages(prev => prev.filter((_, i) => i !== index))
  }

  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault()
      sendMessage(input, selectedImages.length ? selectedImages : undefined)
    }
  }

  const openVoiceModal = () => {
    const SpeechRecognition = (window as any).SpeechRecognition || (window as any).webkitSpeechRecognition
    if (!SpeechRecognition) {
      alert('Voice input is not supported in this browser. Please use Chrome.')
      return
    }
    setVoiceTranscript('')
    setShowVoiceModal(true)
    startVoiceRecording()
  }

  const closeVoiceModal = () => {
    if (isListening) {
      recognitionRef.current?.stop()
      setIsListening(false)
    }
    setShowVoiceModal(false)
    setVoiceTranscript('')
  }

  const startVoiceRecording = () => {
    const SpeechRecognition = (window as any).SpeechRecognition || (window as any).webkitSpeechRecognition
    if (!SpeechRecognition) return

    const recognition = new SpeechRecognition()
    recognition.lang = lang === 'hi' ? 'hi-IN' : lang === 'mr' ? 'mr-IN' : 'en-IN'
    recognition.interimResults = true
    recognition.maxAlternatives = 1
    recognition.continuous = true

    recognition.onresult = (e: any) => {
      let transcript = ''
      for (let i = 0; i < e.results.length; i++) {
        transcript += e.results[i][0].transcript
        if (e.results[i].isFinal) transcript += ' '
      }
      setVoiceTranscript(transcript.trim())
    }
    recognition.onerror = () => setIsListening(false)
    recognition.onend = () => setIsListening(false)

    recognitionRef.current = recognition
    recognition.start()
    setIsListening(true)
  }

  const stopVoiceRecording = () => {
    recognitionRef.current?.stop()
    setIsListening(false)
  }

  const sendVoiceMessage = () => {
    if (voiceTranscript.trim()) {
      sendMessage(voiceTranscript.trim())
      closeVoiceModal()
    }
  }

  const switchLang = (newLang: Language) => {
    if (newLang === lang) return
    window.speechSynthesis?.cancel()
    setLang(newLang)
  }

  return (
    <div className="min-h-screen tile-pattern flex items-center justify-center p-4">
      <div className="w-full max-w-lg flex flex-col shadow-xl rounded-2xl overflow-hidden" style={{ height: '100vh', maxHeight: '780px', background: 'var(--tile-surface)', boxShadow: 'var(--shadow-lg)' }}>

        {/* Header */}
        <div className="px-5 py-4 flex items-center gap-4 border-b" style={{ background: 'var(--tile-dark)', borderColor: 'rgba(255,255,255,0.08)' }}>
          <div className="w-11 h-11 rounded-xl flex items-center justify-center text-xl flex-shrink-0" style={{ background: 'var(--tile-accent)' }}>
            <svg className="w-6 h-6 text-white" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 21V5a2 2 0 00-2-2H7a2 2 0 00-2 2v16m14 0h2m-2 0h-5m-9 0H3m2 0h5M9 7h1m-1 4h1m4-4h1m-1 4h1m-5 10v-5a1 1 0 011-1h2a1 1 0 011 1v5m-4 0h4" /></svg>
          </div>
          <div className="flex-1 min-w-0">
            <h1 className="font-semibold text-base tracking-tight" style={{ color: '#fff', fontFamily: 'var(--font-body)' }}>
              Tiles Assistant
            </h1>
            <p className="text-xs mt-0.5" style={{ color: 'rgba(255,255,255,0.7)' }}>
              Hindi · Marathi · English
            </p>
          </div>
          <div className="flex items-center gap-2 px-2.5 py-1 rounded-full" style={{ background: 'rgba(13,148,136,0.2)' }}>
            <div className="w-1.5 h-1.5 rounded-full bg-emerald-400 animate-pulse" />
            <span className="text-xs font-medium" style={{ color: '#6ee7b7' }}>Online</span>
          </div>
        </div>

        {/* Language switcher */}
        <div className="flex gap-2 p-3" style={{ background: 'var(--tile-surface)', borderBottom: '1px solid var(--tile-border)' }}>
          {(Object.keys(langLabels) as Language[]).map(l => (
            <button
              key={l}
              onClick={() => switchLang(l)}
              className={`flex-1 py-2.5 rounded-lg text-sm font-medium transition-all duration-200 ${
                lang === l ? 'shadow-sm' : 'hover:bg-slate-50'
              }`}
              style={{
                background: lang === l ? 'var(--tile-accent)' : 'transparent',
                color: lang === l ? '#fff' : 'var(--tile-mid)',
                fontFamily: l !== 'en' ? 'var(--font-indic)' : 'var(--font-body)',
              }}
            >
              {langLabels[l]}
            </button>
          ))}
        </div>

        {/* Chat area */}
        <div
          className="flex-1 p-4 overflow-y-auto flex flex-col gap-4 mb-0"
          style={{ background: '#fafbfc' }}
        >
          {messages.map((msg, i) => (
            <div
              key={i}
              className={`msg-appear flex ${msg.role === 'user' ? 'justify-end' : 'justify-start'}`}
            >
              {msg.role === 'assistant' && (
                <div className="w-8 h-8 rounded-lg flex items-center justify-center flex-shrink-0 mt-0.5 mr-2" style={{ background: 'var(--tile-accent)' }}>
                  <svg className="w-4 h-4 text-white" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 21V5a2 2 0 00-2-2H7a2 2 0 00-2 2v16m14 0h2m-2 0h-5m-9 0H3m2 0h5M9 7h1m-1 4h1m4-4h1m-1 4h1m-5 10v-5a1 1 0 011-1h2a1 1 0 011 1v5m-4 0h4" /></svg>
                </div>
              )}
              <div className={`flex items-end gap-1 ${msg.role === 'user' ? 'flex-row-reverse' : ''}`}>
                <div
                  className={`max-w-[85%] px-4 py-3 text-sm leading-relaxed ${msg.role === 'user' ? 'rounded-2xl rounded-br-md' : 'rounded-2xl rounded-bl-md'}`}
                  style={{
                    background: msg.role === 'user' ? 'var(--tile-accent)' : '#fff',
                    color: msg.role === 'user' ? '#fff' : 'var(--tile-dark)',
                    boxShadow: msg.role === 'assistant' ? 'var(--shadow-sm)' : 'none',
                    border: msg.role === 'assistant' ? '1px solid var(--tile-border)' : 'none',
                    fontFamily: 'var(--font-indic)',
                  }}
                >
                  {msg.content}
                  {msg.images?.length ? (
                    <div className="flex gap-1.5 mt-2 flex-wrap">
                      {msg.images.map((img, j) => (
                        <img key={j} src={img} alt="" className="w-12 h-12 object-cover rounded-lg ring-1 ring-black/5" />
                      ))}
                    </div>
                  ) : null}
                </div>
                {msg.role === 'assistant' && (
                  <div className="flex items-center gap-0.5 mb-0.5">
                    <button
                      type="button"
                      onClick={() => speakText(msg.content)}
                      className="w-8 h-8 rounded-lg flex items-center justify-center flex-shrink-0 hover:bg-slate-100 transition-colors"
                      style={{ color: 'var(--tile-mid)' }}
                      title="Listen"
                    >
                      <svg className="w-4 h-4" fill="currentColor" viewBox="0 0 24 24"><path d="M3 9v6h4l5 5V4L7 9H3zm13.5 3c0-1.77-1.02-3.29-2.5-4.03v8.05c1.48-.73 2.5-2.25 2.5-4.02zM14 3.23v2.06c2.89.86 5 3.54 5 6.71s-2.11 5.85-5 6.71v2.06c4.01-.91 7-4.49 7-8.77s-2.99-7.86-7-8.77z"/></svg>
                    </button>
                    <button
                      type="button"
                      onClick={() => window.speechSynthesis?.cancel()}
                      className="w-8 h-8 rounded-lg flex items-center justify-center flex-shrink-0 hover:bg-slate-100 transition-colors"
                      style={{ color: 'var(--tile-mid)' }}
                      title="Stop"
                    >
                      <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" /></svg>
                    </button>
                  </div>
                )}
              </div>
            </div>
          ))}

          {loading && (
            <div className="flex items-center gap-2 msg-appear">
              <div className="w-8 h-8 rounded-lg flex items-center justify-center flex-shrink-0" style={{ background: 'var(--tile-accent)' }}>
                <svg className="w-4 h-4 text-white" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 21V5a2 2 0 00-2-2H7a2 2 0 00-2 2v16m14 0h2m-2 0h-5m-9 0H3m2 0h5M9 7h1m-1 4h1m4-4h1m-1 4h1m-5 10v-5a1 1 0 011-1h2a1 1 0 011 1v5m-4 0h4" /></svg>
              </div>
              <div className="px-4 py-3 rounded-2xl rounded-bl-md bg-white border border-[var(--tile-border)] shadow-sm">
                <div className="flex gap-1.5 items-center h-4">
                  <span className="typing-dot" />
                  <span className="typing-dot" />
                  <span className="typing-dot" />
                </div>
              </div>
            </div>
          )}
          <div ref={chatEndRef} />
        </div>

        {/* Quick questions */}
        <div className="flex gap-2 flex-wrap p-3" style={{ background: 'var(--tile-surface)', borderTop: '1px solid var(--tile-border)' }}>
          {Object.entries(quickQuestions).map(([key, texts]) => (
            <button
              key={key}
              onClick={() => sendMessage(texts[lang])}
              disabled={loading}
              className="px-3.5 py-2 rounded-lg text-xs font-medium transition-all hover:bg-slate-50 disabled:opacity-40 disabled:hover:bg-transparent"
              style={{
                background: 'transparent',
                border: '1px solid var(--tile-border)',
                color: 'var(--tile-mid)',
                fontFamily: lang !== 'en' ? 'var(--font-indic)' : 'var(--font-body)',
              }}
            >
              {texts[lang]}
            </button>
          ))}
        </div>

        {/* Image preview */}
        {selectedImages.length > 0 && (
          <div className="flex gap-2 flex-wrap px-3 pb-2" style={{ background: 'var(--tile-surface)', borderTop: '1px solid var(--tile-border)' }}>
            {selectedImages.map((img, i) => (
              <div key={i} className="relative group">
                <img src={img} alt="" className="w-14 h-14 object-cover rounded-lg ring-1 ring-black/5" />
                <button
                  type="button"
                  onClick={() => removeImage(i)}
                  className="absolute -top-1 -right-1 w-5 h-5 rounded-full bg-red-500 text-white text-xs flex items-center justify-center hover:bg-red-600 transition-colors shadow-sm"
                >
                  ×
                </button>
              </div>
            ))}
          </div>
        )}

        {/* Input area */}
        <div className="flex gap-2 items-center p-3" style={{ background: 'var(--tile-surface)', borderTop: '1px solid var(--tile-border)' }}>
          <input
            ref={fileInputRef}
            type="file"
            accept="image/jpeg,image/png,image/webp,image/gif"
            multiple
            className="hidden"
            onChange={handleImageSelect}
          />
          <button
            type="button"
            onClick={() => fileInputRef.current?.click()}
            className="w-10 h-10 rounded-lg flex items-center justify-center flex-shrink-0 transition-all hover:bg-slate-100"
            style={{ color: 'var(--tile-mid)' }}
            title="Upload image"
          >
            <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 16l4.586-4.586a2 2 0 012.828 0L16 16m-2-2l1.586-1.586a2 2 0 012.828 0L20 14m-6-6h.01M6 20h12a2 2 0 002-2V6a2 2 0 00-2-2H6a2 2 0 00-2 2v12a2 2 0 002 2z" /></svg>
          </button>
          <button
            type="button"
            onClick={openVoiceModal}
            className="w-10 h-10 rounded-lg flex items-center justify-center flex-shrink-0 transition-all hover:bg-slate-100"
            style={{ color: 'var(--tile-mid)' }}
            title="Voice input"
          >
            <svg className="w-5 h-5" fill="currentColor" viewBox="0 0 24 24"><path d="M12 14c1.66 0 3-1.34 3-3V5c0-1.66-1.34-3-3-3S9 3.34 9 5v6c0 1.66 1.34 3 3 3zm5.3-3c0 3-2.54 5.1-5.3 5.1S6.7 14 6.7 11H5c0 3.41 2.72 6.23 6 6.72V21h2v-3.28c3.28-.48 6-3.3 6-6.72h-1.7z"/></svg>
          </button>
          <input
            ref={inputRef}
            value={input}
            onChange={e => setInput(e.target.value)}
            onKeyDown={handleKeyDown}
            placeholder={
              lang === 'hi' ? 'अपना सवाल टाइप करें...' :
              lang === 'mr' ? 'तुमचा प्रश्न टाइप करा...' :
              'Type your question...'
            }
            disabled={loading}
            className="flex-1 bg-slate-50 border border-slate-200 rounded-lg px-4 py-2.5 text-sm outline-none focus:ring-2 focus:ring-teal-200 focus:border-teal-400 disabled:opacity-50"
            style={{
              color: 'var(--tile-dark)',
              fontFamily: lang !== 'en' ? 'var(--font-indic)' : 'var(--font-body)',
            }}
          />
          <button
            onClick={() => sendMessage(input, selectedImages.length ? selectedImages : undefined)}
            disabled={loading || (!input.trim() && !selectedImages.length)}
            className="w-10 h-10 rounded-lg flex items-center justify-center flex-shrink-0 text-white transition-all disabled:opacity-40 hover:opacity-90"
            style={{ background: 'var(--tile-accent)' }}
          >
            <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 19l9 2-9-18-9 18 9-2zm0 0v-8" /></svg>
          </button>
        </div>
      </div>

      {/* Voice recording modal */}
      <AnimatePresence>
        {showVoiceModal && (
          <motion.div
            key="voice-overlay"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.2 }}
            className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/50 backdrop-blur-sm"
            onClick={closeVoiceModal}
          >
            <motion.div
              key="voice-modal"
              initial={{ opacity: 0, scale: 0.9, y: -20 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.95 }}
              transition={{ type: 'spring', duration: 0.6, bounce: 0.4 }}
              className="w-full max-w-sm rounded-2xl bg-white shadow-2xl p-6 relative overflow-hidden"
              onClick={e => e.stopPropagation()}
            >
              <motion.div
                className="absolute -top-12 -right-12 w-24 h-24 rounded-full bg-teal-400/20 blur-2xl"
                animate={{ opacity: [0.3, 0.6, 0.3] }}
                transition={{ duration: 2, repeat: Infinity }}
              />
              <motion.div
                className="absolute -bottom-8 -left-8 w-20 h-20 rounded-full bg-cyan-400/20 blur-xl"
                animate={{ opacity: [0.2, 0.5, 0.2] }}
                transition={{ duration: 2.5, repeat: Infinity, delay: 0.5 }}
              />

              <div className="relative">
                <div className="flex items-center justify-between mb-4">
                  <h3 className="font-semibold text-lg" style={{ color: 'var(--tile-dark)' }}>
                    Voice Input
                  </h3>
                  <motion.button
                    type="button"
                    onClick={closeVoiceModal}
                    whileHover={{ scale: 1.1 }}
                    whileTap={{ scale: 0.95 }}
                    className="w-8 h-8 rounded-lg flex items-center justify-center hover:bg-slate-100 text-slate-500"
                  >
                    <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" /></svg>
                  </motion.button>
                </div>

                <div className="min-h-[120px] mb-4 p-4 rounded-xl bg-gradient-to-br from-slate-50 to-teal-50/30 border border-slate-200 relative overflow-hidden">
                  {[0, 0.5, 1].map((delay) => (
                    <motion.div
                      key={delay}
                      className="absolute inset-[-8px] rounded-2xl border-2 border-teal-400"
                      initial={{ scale: 0.9, opacity: 0.7 }}
                      animate={{ scale: 1.15, opacity: 0 }}
                      transition={{ duration: 1.5, repeat: Infinity, delay }}
                    />
                  ))}
                  <div className="relative flex flex-col items-center gap-3 min-h-[3rem]">
                    <div className="flex items-end justify-center gap-1.5 h-10">
                      {[...Array(8)].map((_, i) => (
                        <motion.div
                          key={i}
                          className="w-1.5 h-7 rounded-full bg-gradient-to-t from-teal-500 to-teal-300 origin-bottom"
                          animate={{ scaleY: [0.2, 1, 0.2] }}
                          transition={{ duration: 0.6, repeat: Infinity, delay: i * 0.08 }}
                        />
                      ))}
                    </div>
                    <p className={`text-sm w-full ${voiceTranscript ? 'text-left' : 'text-center'}`} style={{ color: 'var(--tile-dark)', fontFamily: 'var(--font-indic)' }}>
                      {voiceTranscript || 'Listening...'}
                    </p>
                  </div>
                </div>

                <div className="flex gap-3">
                  <motion.button
                    type="button"
                    onClick={stopVoiceRecording}
                    whileHover={{ scale: 1.05 }}
                    whileTap={{ scale: 0.95 }}
                    className="flex-1 py-3 rounded-xl font-medium text-white flex items-center justify-center gap-2 bg-red-500 hover:bg-red-600 shadow-lg"
                  >
                    <svg className="w-5 h-5" fill="currentColor" viewBox="0 0 24 24"><rect x="6" y="6" width="12" height="12" rx="2" /></svg>
                    Stop
                  </motion.button>
                  <motion.button
                    type="button"
                    onClick={sendVoiceMessage}
                    disabled={!voiceTranscript.trim()}
                    whileHover={voiceTranscript.trim() ? { scale: 1.05 } : {}}
                    whileTap={voiceTranscript.trim() ? { scale: 0.95 } : {}}
                    className="flex-1 py-3 rounded-xl font-medium text-white flex items-center justify-center gap-2 disabled:opacity-40 disabled:cursor-not-allowed"
                    style={{ background: 'var(--tile-accent)' }}
                  >
                    <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 19l9 2-9-18-9 18 9-2zm0 0v-8" /></svg>
                    Send
                  </motion.button>
                </div>
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  )
}
