import { useState } from 'react'
import { useSessionStore } from '../store/sessionStore.js'
import {
  SUGGESTION_PROMPT,
  CHAT_PROMPT,
  DETAIL_PROMPT,
  DEFAULT_SUGGESTION_CONTEXT_SECONDS,
  DEFAULT_CHAT_CONTEXT_SECONDS,
  DEFAULT_MODEL,
} from '../prompts/defaults.js'

export function SettingsModal({ onClose }) {
  const { apiKey, setApiKey, settings, updateSettings } = useSessionStore()

  const [key, setKey] = useState(apiKey)
  const [model, setModel] = useState(settings.model)
  const [ctxWindow, setCtxWindow] = useState(settings.contextWindowSecs)
  const [chatCtxSecs, setChatCtxSecs] = useState(settings.chatContextSecs)
  const [suggPrompt, setSuggPrompt] = useState(settings.suggestionPrompt)
  const [chatPrompt, setChatPrompt] = useState(settings.chatPrompt)
  const [detailPrompt, setDetailPrompt] = useState(settings.detailPrompt)
  const [saved, setSaved] = useState(false)

  const save = () => {
    setApiKey(key.trim())
    updateSettings({
      model: model.trim(),
      contextWindowSecs: Math.max(30, Number(ctxWindow)),
      chatContextSecs: Math.max(0, Number(chatCtxSecs)),
      suggestionPrompt: suggPrompt,
      chatPrompt: chatPrompt,
      detailPrompt: detailPrompt,
    })
    setSaved(true)
    setTimeout(() => {
      setSaved(false)
      onClose()
    }, 800)
  }

  const resetPrompts = () => {
    setSuggPrompt(SUGGESTION_PROMPT)
    setChatPrompt(CHAT_PROMPT)
    setDetailPrompt(DETAIL_PROMPT)
    setCtxWindow(DEFAULT_SUGGESTION_CONTEXT_SECONDS)
    setChatCtxSecs(DEFAULT_CHAT_CONTEXT_SECONDS)
    setModel(DEFAULT_MODEL)
  }

  return (
    <div className="modal-overlay" onClick={onClose}>
      <div className="modal" onClick={e => e.stopPropagation()}>
        <div className="modal-header">
          <h2 className="modal-title">Settings</h2>
          <button className="btn-close" onClick={onClose}>✕</button>
        </div>

        <div className="modal-body">
          {/* API Key */}
          <div className="field-group">
            <label className="field-label">
              Groq API Key
              <span className="field-hint"> — stored only in your browser</span>
            </label>
            <input
              type="password"
              className="field-input"
              value={key}
              onChange={e => setKey(e.target.value)}
              placeholder="gsk_..."
              autoComplete="off"
            />
          </div>

          {/* Model */}
          <div className="field-group">
            <label className="field-label">
              Model
              <span className="field-hint"> — used for suggestions and chat</span>
            </label>
            <input
              type="text"
              className="field-input"
              value={model}
              onChange={e => setModel(e.target.value)}
              placeholder="openai/gpt-oss-120b"
            />
            <div className="field-hint-block">
              Default: <code>openai/gpt-oss-120b</code> · Also available: <code>llama-3.3-70b-versatile</code> · <code>mixtral-8x7b-32768</code>
            </div>
          </div>

          {/* Suggestion context window */}
          <div className="field-group">
            <label className="field-label">
              Suggestion Context Window
              <span className="field-hint"> — seconds of recent transcript to include</span>
            </label>
            <input
              type="number"
              className="field-input field-input--short"
              value={ctxWindow}
              onChange={e => setCtxWindow(e.target.value)}
              min={30}
              max={600}
              step={30}
            />
          </div>

          {/* Chat context window */}
          <div className="field-group">
            <label className="field-label">
              Chat Context Window
              <span className="field-hint"> — seconds of transcript for chat answers (0 = full)</span>
            </label>
            <input
              type="number"
              className="field-input field-input--short"
              value={chatCtxSecs}
              onChange={e => setChatCtxSecs(e.target.value)}
              min={0}
              max={3600}
              step={60}
            />
          </div>

          {/* Suggestion prompt */}
          <div className="field-group">
            <label className="field-label">
              Live Suggestion Prompt
              <span className="field-hint"> — use <code>{'{transcript}'}</code> as placeholder</span>
            </label>
            <textarea
              className="field-textarea"
              value={suggPrompt}
              onChange={e => setSuggPrompt(e.target.value)}
              rows={12}
            />
          </div>

          {/* Detail prompt */}
          <div className="field-group">
            <label className="field-label">
              Card Detail Prompt
              <span className="field-hint"> — used when a suggestion card is clicked; use <code>{'{transcript}'}</code></span>
            </label>
            <textarea
              className="field-textarea"
              value={detailPrompt}
              onChange={e => setDetailPrompt(e.target.value)}
              rows={6}
            />
          </div>

          {/* Chat prompt */}
          <div className="field-group">
            <label className="field-label">
              Chat System Prompt
              <span className="field-hint"> — use <code>{'{transcript}'}</code> as placeholder</span>
            </label>
            <textarea
              className="field-textarea"
              value={chatPrompt}
              onChange={e => setChatPrompt(e.target.value)}
              rows={8}
            />
          </div>
        </div>

        <div className="modal-footer">
          <button className="btn-secondary" onClick={resetPrompts}>
            Reset prompts to defaults
          </button>
          <button className="btn-primary" onClick={save}>
            {saved ? '✓ Saved' : 'Save & Close'}
          </button>
        </div>
      </div>
    </div>
  )
}
