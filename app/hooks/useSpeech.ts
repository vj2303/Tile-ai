'use client'

import { useState, useCallback, useRef } from 'react'
import { SPEECH_LANG, type Language } from '../lib/constants'

export function useSpeech(language: Language) {
  const [isRecording, setIsRecording] = useState(false)
  const mediaRecorderRef = useRef<MediaRecorder | null>(null)

  const speak = useCallback((text: string) => {
    if (typeof window === 'undefined' || !window.speechSynthesis) return
    window.speechSynthesis.cancel()
    const utt = new SpeechSynthesisUtterance(text)
    utt.lang = SPEECH_LANG[language]
    utt.rate = 0.9
    utt.pitch = 1
    window.speechSynthesis.speak(utt)
  }, [language])

  const stopSpeaking = useCallback(() => {
    if (typeof window !== 'undefined' && window.speechSynthesis) {
      window.speechSynthesis.cancel()
    }
  }, [])

  const startRecording = useCallback(async (onResult: (text: string) => void, onError: () => void) => {
    if (typeof window === 'undefined') return

    const SpeechRecognition =
      (window as unknown as { SpeechRecognition?: typeof window.SpeechRecognition; webkitSpeechRecognition?: typeof window.SpeechRecognition }).SpeechRecognition ||
      (window as unknown as { SpeechRecognition?: typeof window.SpeechRecognition; webkitSpeechRecognition?: typeof window.SpeechRecognition }).webkitSpeechRecognition

    if (!SpeechRecognition) {
      onError()
      return
    }

    try {
      await navigator.mediaDevices.getUserMedia({ audio: true })
      const recognition = new SpeechRecognition()
      recognition.lang = SPEECH_LANG[language]
      recognition.continuous = false
      recognition.interimResults = false

      recognition.onresult = (e: SpeechRecognitionEvent) => {
        const transcript = e.results[0][0].transcript
        onResult(transcript)
        setIsRecording(false)
      }

      recognition.onerror = () => {
        onError()
        setIsRecording(false)
      }

      recognition.onend = () => setIsRecording(false)

      recognition.start()
      setIsRecording(true)

      mediaRecorderRef.current = { stop: () => recognition.stop() } as unknown as MediaRecorder
    } catch {
      onError()
    }
  }, [language])

  const stopRecording = useCallback(() => {
    mediaRecorderRef.current?.stop()
    setIsRecording(false)
  }, [])

  return { speak, stopSpeaking, startRecording, stopRecording, isRecording }
}
