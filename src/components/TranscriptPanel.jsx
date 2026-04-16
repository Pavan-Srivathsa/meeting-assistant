import { useEffect, useRef, useState } from 'react'
import { useSessionStore } from '../store/sessionStore.js'
import { useAudioRecorder } from '../hooks/useAudioRecorder.js'

export function TranscriptPanel() {
  const { transcriptChunks, addTranscriptChunk } = useSessionStore()
  const { isRecording, startRecording, stopRecording } = useAudioRecorder()
  const bottomRef = useRef(null)
  const [showPaste, setShowPaste] = useState(false)
  const [pasteText, setPasteText] = useState('')

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: 'smooth' })
  }, [transcriptChunks])

  const toggleRecording = async () => {
    try {
      if (isRecording) await stopRecording()
      else await startRecording()
    } catch (err) {
      alert(err.message)
    }
  }

  const handlePasteImport = () => {
    const lines = pasteText.trim().split('\n\n').filter(Boolean)
    // Split into ~30s-sized chunks (by paragraph or every ~500 chars)
    if (lines.length > 1) {
      lines.forEach(line => { if (line.trim()) addTranscriptChunk(line.trim()) })
    } else {
      // Single block — chunk every 500 chars to simulate time segments
      const text = pasteText.trim()
      for (let i = 0; i < text.length; i += 500) {
        addTranscriptChunk(text.slice(i, i + 500).trim())
      }
    }
    setPasteText('')
    setShowPaste(false)
  }

  return (
    <div className="panel">
      <div className="panel-header">
        <span className="panel-title">Transcript</span>
        <div className="header-btn-group">
          <button
            className="btn-paste-toggle"
            onClick={() => setShowPaste(v => !v)}
            title="Paste a transcript manually"
          >
            ↳ Paste
          </button>
          <button
            className={`btn-mic ${isRecording ? 'btn-mic--active' : ''}`}
            onClick={toggleRecording}
          >
            <span className={`mic-dot ${isRecording ? 'mic-dot--live' : ''}`} />
            {isRecording ? 'Stop' : 'Record'}
          </button>
        </div>
      </div>

      {showPaste && (
        <div className="paste-area">
          <textarea
            className="paste-textarea"
            value={pasteText}
            onChange={e => setPasteText(e.target.value)}
            placeholder="Paste any transcript text here and click Import. It will be split into chunks and suggestions will work immediately."
            rows={5}
            autoFocus
          />
          <div className="paste-actions">
            <button className="btn-secondary" onClick={() => setShowPaste(false)}>Cancel</button>
            <button
              className="btn-primary"
              onClick={handlePasteImport}
              disabled={!pasteText.trim()}
            >
              Import
            </button>
          </div>
        </div>
      )}

      <div className="panel-body transcript-body">
        {isRecording && transcriptChunks.length === 0 && (
          <div className="status-line">
            <span className="pulse" /> Listening — transcript appears every 30s
          </div>
        )}
        {!isRecording && transcriptChunks.length === 0 && (
          <div className="empty-hint">
            Press Record to capture audio,<br />or use ↳ Paste to import a transcript.
          </div>
        )}
        {transcriptChunks.map((chunk, i) => (
          <div key={i} className="transcript-chunk">
            <span className="chunk-ts">{fmtTime(chunk.timestamp)}</span>
            <span className="chunk-text">{chunk.text}</span>
          </div>
        ))}
        <div ref={bottomRef} />
      </div>
    </div>
  )
}

function fmtTime(ts) {
  return new Date(ts).toLocaleTimeString([], {
    hour: '2-digit',
    minute: '2-digit',
    second: '2-digit',
  })
}
