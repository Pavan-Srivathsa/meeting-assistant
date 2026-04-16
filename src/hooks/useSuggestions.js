import { useEffect, useRef, useCallback } from 'react'
import { useSessionStore } from '../store/sessionStore.js'
import { generateSuggestions } from '../api/suggest.js'

const REFRESH_INTERVAL_MS = 30_000

export function useSuggestions() {
  const timerRef = useRef(null)
  const {
    isRecording,
    isLoadingSuggestions,
    setLoadingSuggestions,
    addSuggestionBatch,
    getRecentTranscript,
    settings,
  } = useSessionStore()

  const refresh = useCallback(async () => {
    const transcript = getRecentTranscript()
    if (!transcript) return
    if (isLoadingSuggestions) return

    setLoadingSuggestions(true)
    try {
      const suggestions = await generateSuggestions(transcript, {
        prompt: settings.suggestionPrompt,
        model: settings.model,
      })
      addSuggestionBatch(suggestions)
    } catch (err) {
      console.error('[Suggestion error]', err)
    } finally {
      setLoadingSuggestions(false)
    }
  }, [getRecentTranscript, isLoadingSuggestions, setLoadingSuggestions, addSuggestionBatch, settings])

  // Auto-refresh every 30s while recording
  useEffect(() => {
    if (isRecording) {
      timerRef.current = setInterval(refresh, REFRESH_INTERVAL_MS)
    } else {
      clearInterval(timerRef.current)
    }
    return () => clearInterval(timerRef.current)
  }, [isRecording, refresh])

  return { refresh, isLoading: isLoadingSuggestions }
}
