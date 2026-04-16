const TYPE_META = {
  answer:        { label: 'Answer',        color: '#4ade80' },
  question:      { label: 'Follow Up',     color: '#60a5fa' },
  talking_point: { label: 'Talking Point', color: '#fbbf24' },
  fact_check:    { label: 'Fact Check',    color: '#f87171' },
  clarification: { label: 'Clarify',       color: '#c084fc' },
}

const DEFAULT_META = { label: 'Insight', color: '#94a3b8' }

export function SuggestionCard({ suggestion, onClick }) {
  const meta = TYPE_META[suggestion.type] || DEFAULT_META

  return (
    <button
      className="suggestion-card"
      onClick={() => onClick(suggestion)}
      style={{ '--accent': meta.color }}
    >
      <div className="card-type" style={{ color: meta.color }}>
        {meta.label}
      </div>
      <div className="card-preview">{suggestion.preview}</div>
      <div className="card-cta">Deep dive →</div>
    </button>
  )
}
