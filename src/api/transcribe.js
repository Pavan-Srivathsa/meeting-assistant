import { groqFetch } from './groq.js'

/**
 * Transcribes an audio blob via Whisper Large V3 on Groq.
 * Returns the transcript text, or empty string if audio is too short/silent.
 */
export async function transcribeAudio(audioBlob) {
  // Skip blobs that are too small to contain meaningful speech
  if (!audioBlob || audioBlob.size < 2000) return ''

  const formData = new FormData()
  formData.append('file', audioBlob, 'audio.webm')
  formData.append('model', 'whisper-large-v3')
  formData.append('response_format', 'json')
  formData.append('language', 'en')

  const res = await groqFetch('/audio/transcriptions', {
    method: 'POST',
    body: formData,
  })

  const data = await res.json()
  return data.text?.trim() || ''
}
