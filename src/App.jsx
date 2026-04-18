import { useState, useEffect } from 'react'
import { TranscriptPanel } from './components/TranscriptPanel.jsx'
import { SuggestionsPanel } from './components/SuggestionsPanel.jsx'
import { ChatPanel } from './components/ChatPanel.jsx'
import { SettingsModal } from './components/SettingsModal.jsx'
import { ExportButton } from './components/ExportButton.jsx'
import { ChatHistorySidebar } from './components/ChatHistorySidebar.jsx'
import { useSessionStore } from './store/sessionStore.js'

export default function App() {
  const [showSettings, setShowSettings] = useState(false)
  const { apiKey } = useSessionStore()

  // Open settings automatically on first load if no key present
  useEffect(() => {
    if (!apiKey) setShowSettings(true)
  }, []) // eslint-disable-line react-hooks/exhaustive-deps

  return (
    <div className="app">
      <header className="app-header">
        <div className="header-brand">
          <span className="brand-dot" />
          <span className="brand-name">Meeting Intelligence</span>
        </div>
        <div className="header-actions">
          <ExportButton />
          <button
            className="btn-settings"
            onClick={() => setShowSettings(true)}
          >
            ⚙ Settings
          </button>
        </div>
      </header>

      <main className="app-main">
        <ChatHistorySidebar />
        <TranscriptPanel />
        <SuggestionsPanel />
        <ChatPanel />
      </main>

      {showSettings && (
        <SettingsModal onClose={() => setShowSettings(false)} />
      )}
    </div>
  )
}
