import { useCallback, useState } from 'react'
import { useSessionStore } from '../store/sessionStore.js'
import { transcribeFile } from '../api/transcribeFile.js'

export function useFileUpload() {
  const [isUploading, setIsUploading] = useState(false)
  const [progress, setProgress] = useState(null)
  const { addTranscriptChunk } = useSessionStore()

  const uploadFile = useCallback(async (file) => {
    setIsUploading(true)
    setProgress(file.size > 25 * 1024 * 1024 ? 'Trimming audio to 25MB…' : 'Transcribing…')

    try {
      await transcribeFile(file, (text, chunkIndex, totalChunks) => {
        addTranscriptChunk(text)
        if (totalChunks > 1) {
          setProgress(`Transcribed segment ${chunkIndex} of ${totalChunks}…`)
        }
      })
    } catch (err) {
      console.error('[File upload error]', err)
      throw new Error('Failed to transcribe file. Make sure it is a valid audio or video file.')
    } finally {
      setIsUploading(false)
      setProgress(null)
    }
  }, [addTranscriptChunk])

  return { isUploading, progress, uploadFile }
}
