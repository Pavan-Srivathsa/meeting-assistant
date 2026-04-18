import { useCallback, useRef, useState } from 'react'
import { useSessionStore } from '../store/sessionStore.js'
import { transcribeFile } from '../api/transcribeFile.js'

const MAX_FILE_BYTES = 25 * 1024 * 1024

export function useFileUpload() {
  const [isUploading, setIsUploading] = useState(false)
  const [progress, setProgress] = useState(null)
  const { addTranscriptChunk, requestRefresh } = useSessionStore()
  const abortRef = useRef(null)

  const cancelUpload = useCallback(() => {
    abortRef.current?.abort()
  }, [])

  const uploadFile = useCallback(async (file) => {
    const controller = new AbortController()
    abortRef.current = controller

    setIsUploading(true)
    setProgress(file.size > MAX_FILE_BYTES ? 'Decoding audio…' : 'Transcribing…')

    try {
      await transcribeFile(
        file,
        (text, chunkIndex, totalChunks) => {
          addTranscriptChunk(text)
          setProgress(
            totalChunks > 1
              ? `Transcribing part ${chunkIndex} of ${totalChunks}…`
              : 'Transcribing…'
          )
        },
        controller.signal,
      )
      // Signal useSuggestions to generate immediately — no dual-hook needed
      setProgress('Generating suggestions…')
      requestRefresh()
    } catch (err) {
      if (err.name === 'AbortError') return
      console.error('[File upload error]', err)
      throw new Error('Failed to transcribe file. Make sure it is a valid audio or video file.')
    } finally {
      abortRef.current = null
      setIsUploading(false)
      setProgress(null)
    }
  }, [addTranscriptChunk, requestRefresh])

  return { isUploading, progress, uploadFile, cancelUpload }
}
