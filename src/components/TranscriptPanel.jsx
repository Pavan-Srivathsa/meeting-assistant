import { useEffect, useRef, useState } from 'react'
import { useSessionStore } from '../store/sessionStore.js'
import { useAudioRecorder } from '../hooks/useAudioRecorder.js'
import { useFileUpload } from '../hooks/useFileUpload.js'

export function TranscriptPanel() {
  const { transcriptChunks, addTranscriptChunk, requestRefresh } = useSessionStore()
  const { isRecording, startRecording, stopRecording } = useAudioRecorder()
  const { isUploading, progress, uploadFile, cancelUpload } = useFileUpload()
  const bottomRef = useRef(null)
  const fileInputRef = useRef(null)
  const [showPaste, setShowPaste] = useState(false)
  const [pasteText, setPasteText] = useState('')
  const [uploadError, setUploadError] = useState(null)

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
    requestRefresh()
  }

  const handleFileChange = async (e) => {
    const file = e.target.files?.[0]
    if (!file) return
    // Reset input so the same file can be re-uploaded if needed
    e.target.value = ''
    setUploadError(null)
    try {
      await uploadFile(file)
    } catch (err) {
      setUploadError(err.message)
    }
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
          {/* Hidden file input — accepts all audio + video formats */}
          <input
            ref={fileInputRef}
            type="file"
            accept="audio/*,video/*"
            style={{ display: 'none' }}
            onChange={handleFileChange}
          />
          {isUploading ? (
            <button
              className="btn-cancel"
              onClick={cancelUpload}
              title="Cancel upload"
            >
              ✕ Cancel
            </button>
          ) : (
            <button
              className="btn-upload"
              onClick={() => fileInputRef.current?.click()}
              disabled={isRecording}
              title="Upload an audio or video file to transcribe"
            >
              ↑ Upload
            </button>
          )}
          <button
            className={`btn-mic ${isRecording ? 'btn-mic--active' : ''}`}
            onClick={toggleRecording}
            disabled={isUploading}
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

      {uploadError && (
        <div className="upload-error">
          {uploadError}
          <button className="upload-error-dismiss" onClick={() => setUploadError(null)}>✕</button>
        </div>
      )}

      <div className="panel-body transcript-body">
        {isUploading && (
          <div className="status-line">
            <span className="pulse" /> {progress || 'Transcribing file…'}
          </div>
        )}
        {isRecording && transcriptChunks.length === 0 && (
          <div className="status-line">
            <span className="pulse" /> Listening — transcript appears every 30s
          </div>
        )}
        {!isRecording && !isUploading && transcriptChunks.length === 0 && (
          <div className="empty-hint">
            Press Record to capture audio, use ↑ Upload for a file,<br />or use ↳ Paste to import a transcript.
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
