import { create } from 'zustand'
import {
  SUGGESTION_PROMPT,
  CHAT_PROMPT,
  DETAIL_PROMPT,
  DEFAULT_SUGGESTION_CONTEXT_SECONDS,
  DEFAULT_CHAT_CONTEXT_SECONDS,
  DEFAULT_MODEL,
} from '../prompts/defaults.js'
import { getApiKey as readKey, setApiKey as writeKey } from '../api/groq.js'

export const useSessionStore = create((set, get) => ({
  // ─── API key ────────────────────────────────────────────────────────────────
  apiKey: readKey(),
  setApiKey(key) {
    writeKey(key)
    set({ apiKey: key })
  },

  // ─── Settings ───────────────────────────────────────────────────────────────
  settings: {
    suggestionPrompt: SUGGESTION_PROMPT,
    chatPrompt: CHAT_PROMPT,
    detailPrompt: DETAIL_PROMPT,
    contextWindowSecs: DEFAULT_SUGGESTION_CONTEXT_SECONDS,
    chatContextSecs: DEFAULT_CHAT_CONTEXT_SECONDS,
    model: DEFAULT_MODEL,
  },
  updateSettings(patch) {
    set(state => ({ settings: { ...state.settings, ...patch } }))
  },

  // ─── Recording state ────────────────────────────────────────────────────────
  isRecording: false,
  setRecording(val) { set({ isRecording: val }) },

  // ─── Flush chunk (registered by useAudioRecorder) ───────────────────────────
  _flushChunk: null,
  registerFlushChunk(fn) { set({ _flushChunk: fn }) },

  // ─── Transcript ─────────────────────────────────────────────────────────────
  // Each chunk: { text: string, timestamp: number }
  transcriptChunks: [],
  addTranscriptChunk(text) {
    if (!text?.trim()) return
    set(state => ({
      transcriptChunks: [
        ...state.transcriptChunks,
        { text: text.trim(), timestamp: Date.now() },
      ],
    }))
  },

  // ─── Suggestions ────────────────────────────────────────────────────────────
  suggestionBatches: [],
  isLoadingSuggestions: false,
  setLoadingSuggestions(val) { set({ isLoadingSuggestions: val }) },
  addSuggestionBatch(suggestions) {
    if (!suggestions?.length) return
    set(state => ({
      suggestionBatches: [
        { timestamp: Date.now(), suggestions },
        ...state.suggestionBatches,
      ],
    }))
  },

  // ─── Chat ────────────────────────────────────────────────────────────────────
  // Each message: { id, role, content, timestamp, streaming }
  chatMessages: [],
  addUserMessage(content) {
    const id = `msg-${Date.now()}`
    set(state => ({
      chatMessages: [
        ...state.chatMessages,
        { id, role: 'user', content, timestamp: Date.now(), streaming: false },
      ],
    }))
    return id
  },
  addAssistantPlaceholder() {
    const id = `msg-${Date.now()}-ai`
    set(state => ({
      chatMessages: [
        ...state.chatMessages,
        { id, role: 'assistant', content: '', timestamp: Date.now(), streaming: true },
      ],
    }))
    return id
  },
  appendToMessage(id, token) {
    set(state => ({
      chatMessages: state.chatMessages.map(m =>
        m.id === id ? { ...m, content: m.content + token } : m
      ),
    }))
  },
  finalizeMessage(id) {
    set(state => ({
      chatMessages: state.chatMessages.map(m =>
        m.id === id ? { ...m, streaming: false } : m
      ),
    }))
  },

  // ─── Suggestion refresh trigger ─────────────────────────────────────────────
  refreshTrigger: 0,
  requestRefresh() { set(state => ({ refreshTrigger: state.refreshTrigger + 1 })) },

  // ─── Session clear ───────────────────────────────────────────────────────────
  clearCurrentSession() {
    set({
      chatMessages: [],
      transcriptChunks: [],
      suggestionBatches: [],
      isRecording: false,
    })
  },

  // ─── Derived helpers ─────────────────────────────────────────────────────────
  getRecentTranscript() {
    const { transcriptChunks, settings } = get()
    const cutoff = Date.now() - settings.contextWindowSecs * 1000
    return transcriptChunks
      .filter(c => c.timestamp >= cutoff)
      .map(c => c.text)
      .join(' ')
      .trim()
  },
  getFullTranscript() {
    return get()
      .transcriptChunks
      .map(c => c.text)
      .join(' ')
      .trim()
  },
  getChatTranscript() {
    const { transcriptChunks, settings } = get()
    if (!settings.chatContextSecs) {
      return transcriptChunks.map(c => c.text).join(' ').trim()
    }
    const cutoff = Date.now() - settings.chatContextSecs * 1000
    return transcriptChunks
      .filter(c => c.timestamp >= cutoff)
      .map(c => c.text)
      .join(' ')
      .trim()
  },
  getTranscriptLastNSeconds(secs) {
    const { transcriptChunks } = get()
    if (!secs) return transcriptChunks.map(c => c.text).join(' ').trim()
    const cutoff = Date.now() - secs * 1000
    return transcriptChunks
      .filter(c => c.timestamp >= cutoff)
      .map(c => c.text)
      .join(' ')
      .trim()
  },
}))
