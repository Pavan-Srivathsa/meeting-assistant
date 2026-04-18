import { useSessionStore } from '../store/sessionStore.js'
import { useSuggestions } from '../hooks/useSuggestions.js'
import { useChat } from '../hooks/useChat.js'
import { SuggestionCard } from './SuggestionCard.jsx'

export function SuggestionsPanel() {
  const { suggestionBatches, isLoadingSuggestions, isRecording, _flushChunk } = useSessionStore()
  const { refresh, error } = useSuggestions()
  const { sendMessage } = useChat()

  const handleCardClick = suggestion => {
    sendMessage(suggestion.detail_prompt, 'detail')
  }

  const handleRefresh = async () => {
    if (isRecording && _flushChunk) await _flushChunk()
    refresh(true)
  }

  return (
    <div className="panel">
      <div className="panel-header">
        <span className="panel-title">Live Suggestions</span>
        <button
          className={`btn-refresh ${isLoadingSuggestions ? 'btn-refresh--loading' : ''}`}
          onClick={handleRefresh}
          disabled={isLoadingSuggestions}
        >
          <span className="refresh-icon">↻</span>
          {isLoadingSuggestions ? 'Thinking…' : 'Refresh'}
        </button>
      </div>

      <div className="panel-body suggestions-body">
        {error && (
          <div className="suggestion-error">{error}</div>
        )}
        {isLoadingSuggestions && suggestionBatches.length === 0 && (
          <div className="loading-hint">Analyzing transcript…</div>
        )}
        {!isLoadingSuggestions && !error && suggestionBatches.length === 0 && (
          <div className="empty-hint">
            Suggestions appear automatically once there's transcript content.
            <br />Hit Refresh anytime.
          </div>
        )}

        {isLoadingSuggestions && suggestionBatches.length > 0 && (
          <div className="batch-loading-bar" />
        )}

        {suggestionBatches.map((batch, bi) => (
          <div key={batch.timestamp} className="suggestion-batch">
            <div className="batch-label">{fmtTime(batch.timestamp)}</div>
            <div className="batch-cards">
              {batch.suggestions.map((s, si) => (
                <SuggestionCard key={si} suggestion={s} onClick={handleCardClick} />
              ))}
            </div>
            {bi < suggestionBatches.length - 1 && (
              <div className="batch-divider" />
            )}
          </div>
        ))}
      </div>
    </div>
  )
}

function fmtTime(ts) {
  return new Date(ts).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })
}
