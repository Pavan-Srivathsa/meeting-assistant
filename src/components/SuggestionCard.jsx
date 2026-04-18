const TYPE_META = {
  answer:        { label: 'Answer',        color: '#4ade80' },
  question:      { label: 'Follow Up',     color: '#60a5fa' },
  talking_point: { label: 'Talking Point', color: '#fbbf24' },
  fact_check:    { label: 'Fact Check',    color: '#f87171' },
  clarification: { label: 'Clarify',       color: '#c084fc' },
  action_item:   { label: 'Action Item',   color: '#34d399' },
  red_flag:      { label: 'Red Flag',      color: '#fb923c' },
  pivot:         { label: 'Pivot',         color: '#e879f9' },
  close:         { label: 'Close',         color: '#a78bfa' },
}

const DEFAULT_META = { label: 'Insight', color: '#94a3b8' }

export function SuggestionCard({ suggestion, onClick }) {
  const meta = TYPE_META[suggestion.type] || DEFAULT_META
  const isNow = suggestion.urgency === 'now'

  return (
    <button
      className={`suggestion-card${isNow ? ' suggestion-card--now' : ''}`}
      onClick={() => onClick(suggestion)}
      style={{ '--card-accent': meta.color }}
    >
      <div className="card-header">
        <div className="card-type" style={{ color: meta.color }}>{meta.label}</div>
        {isNow && <div className="card-urgency-badge">NOW</div>}
      </div>
      <div className="card-preview">{suggestion.preview}</div>
      <div className="card-cta">Deep dive →</div>
    </button>
  )
}
