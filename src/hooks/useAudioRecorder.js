import { useRef, useCallback, useEffect } from 'react'
import { useSessionStore } from '../store/sessionStore.js'
import { transcribeAudio } from '../api/transcribe.js'

const CHUNK_DURATION_MS = 30_000

/**
 * Manages mic access, recording, and 30-second chunking.
 * Each chunk is sent to Whisper and the transcript is appended.
 *
 * Strategy: stop/restart MediaRecorder every 30s so each blob is
 * a self-contained audio file that Whisper can parse cleanly.
 */
export function useAudioRecorder() {
  const streamRef = useRef(null)
  const recorderRef = useRef(null)
  const chunksRef = useRef([])
  const timeoutRef = useRef(null)
  const activeRef = useRef(false)

  const { isRecording, setRecording, addTranscriptChunk, registerFlushChunk } = useSessionStore()

  const processAndRestart = useCallback(async () => {
    if (!activeRef.current) return

    // Collect current chunks into a blob and reset
    const blob = new Blob(chunksRef.current, { type: 'audio/webm;codecs=opus' })
    chunksRef.current = []

    // Transcribe in background — don't await, let recording continue
    transcribeAudio(blob)
      .then(text => { if (text) addTranscriptChunk(text) })
      .catch(err => console.error('[Transcription error]', err))

    // Start next 30s chunk
    startChunk()
  }, [addTranscriptChunk])

  const startChunk = useCallback(() => {
    if (!streamRef.current || !activeRef.current) return

    const recorder = new MediaRecorder(streamRef.current, {
      mimeType: MediaRecorder.isTypeSupported('audio/webm;codecs=opus')
        ? 'audio/webm;codecs=opus'
        : 'audio/webm',
    })

    recorder.ondataavailable = e => {
      if (e.data.size > 0) chunksRef.current.push(e.data)
    }

    recorder.onstop = processAndRestart
    recorder.start()
    recorderRef.current = recorder

    timeoutRef.current = setTimeout(() => {
      if (recorderRef.current?.state === 'recording') {
        recorderRef.current.stop()
      }
    }, CHUNK_DURATION_MS)
  }, [processAndRestart])

  const startRecording = useCallback(async () => {
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true, video: false })
      streamRef.current = stream
      activeRef.current = true
      setRecording(true)
      startChunk()
    } catch (err) {
      console.error('[Mic access error]', err)
      throw new Error('Microphone access denied. Please allow mic access and try again.')
    }
  }, [startChunk, setRecording])

  const stopRecording = useCallback(async () => {
    activeRef.current = false
    clearTimeout(timeoutRef.current)

    // Stop recorder — onstop will fire and process the final chunk
    if (recorderRef.current?.state === 'recording') {
      recorderRef.current.onstop = async () => {
        const blob = new Blob(chunksRef.current, { type: 'audio/webm' })
        chunksRef.current = []
        try {
          const text = await transcribeAudio(blob)
          if (text) addTranscriptChunk(text)
        } catch (err) {
          console.error('[Final transcription error]', err)
        }
      }
      recorderRef.current.stop()
    }

    // Release mic
    streamRef.current?.getTracks().forEach(t => t.stop())
    streamRef.current = null
    setRecording(false)
  }, [addTranscriptChunk, setRecording])

  // Flush the current in-progress chunk: stop early, await transcription, restart.
  // Used by the manual Refresh button so the latest spoken words land in the
  // transcript before suggestion generation fires.
  const flushChunk = useCallback(() => new Promise((resolve) => {
    if (!activeRef.current || recorderRef.current?.state !== 'recording') {
      resolve()
      return
    }

    clearTimeout(timeoutRef.current)

    recorderRef.current.onstop = async () => {
      const blob = new Blob(chunksRef.current, { type: 'audio/webm;codecs=opus' })
      chunksRef.current = []
      try {
        const text = await transcribeAudio(blob)
        if (text) addTranscriptChunk(text)
      } catch (err) {
        console.error('[flushChunk error]', err)
      }
      startChunk()
      resolve()
    }

    recorderRef.current.stop()
  }), [addTranscriptChunk, startChunk])

  useEffect(() => {
    registerFlushChunk(flushChunk)
  }, [flushChunk, registerFlushChunk])

  return { isRecording, startRecording, stopRecording, flushChunk }
}
