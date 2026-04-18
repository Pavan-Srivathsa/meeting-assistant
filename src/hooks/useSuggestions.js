import { useEffect, useRef, useCallback, useState } from 'react'
import { useSessionStore } from '../store/sessionStore.js'
import { generateSuggestions } from '../api/suggest.js'

const REFRESH_INTERVAL_MS = 30_000

export function useSuggestions() {
  const isLoadingRef = useRef(false)
  const lastTranscriptRef = useRef('')
  const [error, setError] = useState(null)

  const { isLoadingSuggestions, setLoadingSuggestions, addSuggestionBatch, refreshTrigger } = useSessionStore()

  // useFullContext=true → use full transcript (for uploads/paste where early chunks may be >90s old)
  // useFullContext=false → prefer recent 90s window (for live recording auto-refresh)
  const refresh = useCallback(async (useFullContext = false) => {
    const state = useSessionStore.getState()

    let transcript = useFullContext
      ? state.getFullTranscript()
      : state.getRecentTranscript()
    if (!transcript) transcript = state.getFullTranscript() // always fall back to full

    if (!transcript) {
      console.warn('[Suggestions] No transcript available')
      return
    }
    if (isLoadingRef.current) {
      console.warn('[Suggestions] Already loading, skipping')
      return
    }

    isLoadingRef.current = true
    setLoadingSuggestions(true)
    setError(null)

    console.log('[Suggestions] Generating, transcript length:', transcript.length, useFullContext ? '(full)' : '(recent)')

    try {
      const suggestions = await generateSuggestions(transcript, {
        prompt: state.settings.suggestionPrompt,
        model: state.settings.model,
        previousBatches: state.suggestionBatches,
        chatMessages: state.chatMessages,
      })
      console.log('[Suggestions] Got:', suggestions)
      if (suggestions.length > 0) {
        addSuggestionBatch(suggestions)
        lastTranscriptRef.current = state.getRecentTranscript()
      }
      // Empty array = Step 0 fired (sparse/filler transcript) — silently skip,
      // leave lastTranscriptRef unchanged so the next tick re-evaluates.
    } catch (err) {
      console.error('[Suggestions] Error:', err)
      setError(err.message || 'Failed to generate suggestions')
    } finally {
      isLoadingRef.current = false
      setLoadingSuggestions(false)
    }
  }, [setLoadingSuggestions, addSuggestionBatch])

  // Upload or paste completed — use full transcript so no chunks are missed
  useEffect(() => {
    if (refreshTrigger > 0) refresh(true)
  }, [refreshTrigger]) // eslint-disable-line react-hooks/exhaustive-deps

  // Auto-refresh every 30s only while recording AND transcript has new content
  useEffect(() => {
    const timer = setInterval(() => {
      const state = useSessionStore.getState()
      if (!state.isRecording) return
      const recent = state.getRecentTranscript()
      if (recent && recent !== lastTranscriptRef.current) refresh(false)
    }, REFRESH_INTERVAL_MS)
    return () => clearInterval(timer)
  }, [refresh])

  return { refresh, isLoading: isLoadingSuggestions, error }
}
