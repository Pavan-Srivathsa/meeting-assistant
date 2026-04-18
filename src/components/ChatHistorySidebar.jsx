import { useState } from 'react'
import { useSessionStore } from '../store/sessionStore.js'
import { generateSessionTitle } from '../api/summarize.js'

function formatTime(ts) {
  const d = new Date(ts)
  const now = new Date()
  const isToday = d.toDateString() === now.toDateString()
  if (isToday) return d.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })
  return d.toLocaleDateString([], { month: 'short', day: 'numeric' })
}

export function ChatHistorySidebar() {
  const { sessions, chatMessages, transcriptChunks, suggestionBatches, saveCurrentSession, loadSession, deleteSession, clearCurrentSession } = useSessionStore()
  const [saving, setSaving] = useState(false)
  const [activeId, setActiveId] = useState(null)

  const hasContent = chatMessages.length > 0 || transcriptChunks.length > 0 || suggestionBatches.length > 0

  async function handleNewSession() {
    if (!hasContent) return
    setSaving(true)
    try {
      const title = await generateSessionTitle(chatMessages, transcriptChunks)
      saveCurrentSession(title)
      clearCurrentSession()
      setActiveId(null)
    } finally {
      setSaving(false)
    }
  }

  function handleLoad(id) {
    setActiveId(id)
    loadSession(id)
  }

  function handleDelete(e, id) {
    e.stopPropagation()
    deleteSession(id)
    if (activeId === id) setActiveId(null)
  }

  return (
    <aside className="history-sidebar">
      <div className="history-header">
        <span className="panel-title">History</span>
        <button
          className="history-new-btn"
          onClick={handleNewSession}
          disabled={saving || !hasContent}
          title="Save current session and start new"
        >
          {saving ? '…' : '+ New'}
        </button>
      </div>

      <div className="history-list">
        {sessions.length === 0 && (
          <p className="history-empty">No saved sessions yet.<br />Click "+ New" to save the current chat.</p>
        )}
        {sessions.map(session => (
          <div
            key={session.id}
            className={`history-item${activeId === session.id ? ' history-item--active' : ''}`}
            onClick={() => handleLoad(session.id)}
          >
            <div className="history-item-title">{session.title}</div>
            <div className="history-item-meta">
              <span>{formatTime(session.savedAt)}</span>
              <span>{session.chatMessages.filter(m => m.role === 'user').length} msgs</span>
            </div>
            <button
              className="history-delete-btn"
              onClick={(e) => handleDelete(e, session.id)}
              title="Delete session"
            >
              ×
            </button>
          </div>
        ))}
      </div>
    </aside>
  )
}
