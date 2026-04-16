import { useSessionStore } from '../store/sessionStore.js'
import { exportSession } from '../utils/export.js'

export function ExportButton() {
  const { transcriptChunks, suggestionBatches, chatMessages } = useSessionStore()

  const isEmpty = transcriptChunks.length === 0 &&
    suggestionBatches.length === 0 &&
    chatMessages.length === 0

  const handleExport = () => {
    const json = exportSession({ transcriptChunks, suggestionBatches, chatMessages })
    const blob = new Blob([json], { type: 'application/json' })
    const url = URL.createObjectURL(blob)
    const a = document.createElement('a')
    a.href = url
    a.download = `session-${new Date().toISOString().slice(0, 19).replace(/:/g, '-')}.json`
    document.body.appendChild(a)
    a.click()
    document.body.removeChild(a)
    URL.revokeObjectURL(url)
  }

  return (
    <button
      className="btn-export"
      onClick={handleExport}
      disabled={isEmpty}
      title={isEmpty ? 'Nothing to export yet' : 'Export full session as JSON'}
    >
      ↓ Export
    </button>
  )
}
