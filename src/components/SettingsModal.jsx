import { useState } from 'react'
import { useSessionStore } from '../store/sessionStore.js'
import {
  SUGGESTION_PROMPT,
  CHAT_PROMPT,
  DEFAULT_SUGGESTION_CONTEXT_SECONDS,
  DEFAULT_MODEL,
} from '../prompts/defaults.js'

export function SettingsModal({ onClose }) {
  const { apiKey, setApiKey, settings, updateSettings } = useSessionStore()

  const [key, setKey] = useState(apiKey)
  const [model, setModel] = useState(settings.model)
  const [ctxWindow, setCtxWindow] = useState(settings.contextWindowSecs)
  const [suggPrompt, setSuggPrompt] = useState(settings.suggestionPrompt)
  const [chatPrompt, setChatPrompt] = useState(settings.chatPrompt)
  const [saved, setSaved] = useState(false)

  const save = () => {
    setApiKey(key.trim())
    updateSettings({
      model: model.trim(),
      contextWindowSecs: Math.max(30, Number(ctxWindow)),
      suggestionPrompt: suggPrompt,
      chatPrompt: chatPrompt,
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
    setCtxWindow(DEFAULT_SUGGESTION_CONTEXT_SECONDS)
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
              placeholder="llama-3.3-70b-versatile"
            />
            <div className="field-hint-block">
              Common options: <code>llama-3.3-70b-versatile</code> · <code>llama3-70b-8192</code> · <code>mixtral-8x7b-32768</code>
            </div>
          </div>

          {/* Context window */}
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
