import { groqFetch } from './groq.js'

const MAX_BYTES = 24 * 1024 * 1024  // 24MB — just under Groq's 25MB limit
const WAV_HEADER_BYTES = 44

/**
 * Transcribes an uploaded audio File of any format.
 * - Files ≤ 24MB: sent directly to Whisper.
 * - Files > 24MB: decoded via Web Audio API, trimmed to fit in 24MB WAV, then sent.
 *
 * @param {File} file
 * @param {(text: string, chunkIndex: number, totalChunks: number) => void} onChunk
 */
export async function transcribeFile(file, onChunk) {
  if (file.size <= MAX_BYTES) {
    const text = await transcribeBlob(file, file.name)
    if (text) onChunk(text, 1, 1)
    return
  }

  // Large file: decode, trim to fit 24MB WAV, send once
  const arrayBuffer = await file.arrayBuffer()
  const audioCtx = new AudioContext()
  let audioBuffer
  try {
    audioBuffer = await audioCtx.decodeAudioData(arrayBuffer)
  } finally {
    await audioCtx.close()
  }

  const { sampleRate, numberOfChannels: numChannels, length: totalSamples } = audioBuffer
  const bytesPerSample = 2 // 16-bit PCM
  const maxSamples = Math.floor((MAX_BYTES - WAV_HEADER_BYTES) / (numChannels * bytesPerSample))
  const trimmedSamples = Math.min(totalSamples, maxSamples)

  const channels = []
  for (let ch = 0; ch < numChannels; ch++) {
    channels.push(audioBuffer.getChannelData(ch).subarray(0, trimmedSamples))
  }

  const wavBlob = channelsToWav(channels, sampleRate)
  const text = await transcribeBlob(wavBlob, 'audio.wav')
  if (text) onChunk(text, 1, 1)
}

async function transcribeBlob(blob, filename) {
  if (!blob || blob.size < 2000) return ''

  const formData = new FormData()
  formData.append('file', blob, filename)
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

/**
 * Encodes raw Float32 channel arrays into a 16-bit PCM WAV Blob.
 * @param {Float32Array[]} channels - one array per channel
 * @param {number} sampleRate
 */
function channelsToWav(channels, sampleRate) {
  const numChannels = channels.length
  const numSamples = channels[0].length
  const bitsPerSample = 16
  const bytesPerSample = bitsPerSample / 8
  const blockAlign = numChannels * bytesPerSample
  const dataSize = numSamples * blockAlign
  const buffer = new ArrayBuffer(44 + dataSize)
  const view = new DataView(buffer)

  // RIFF header
  writeStr(view, 0,  'RIFF')
  view.setUint32(4,  36 + dataSize, true)
  writeStr(view, 8,  'WAVE')
  // fmt chunk
  writeStr(view, 12, 'fmt ')
  view.setUint32(16, 16, true)           // chunk size
  view.setUint16(20, 1, true)            // PCM format
  view.setUint16(22, numChannels, true)
  view.setUint32(24, sampleRate, true)
  view.setUint32(28, sampleRate * blockAlign, true)
  view.setUint16(32, blockAlign, true)
  view.setUint16(34, bitsPerSample, true)
  // data chunk
  writeStr(view, 36, 'data')
  view.setUint32(40, dataSize, true)

  // Interleave channels and convert float → int16
  const pcm = new Int16Array(buffer, 44)
  for (let i = 0; i < numSamples; i++) {
    for (let ch = 0; ch < numChannels; ch++) {
      const s = channels[ch][i]
      pcm[i * numChannels + ch] = Math.max(-32768, Math.min(32767, Math.round(s * 32767)))
    }
  }

  return new Blob([buffer], { type: 'audio/wav' })
}

function writeStr(view, offset, str) {
  for (let i = 0; i < str.length; i++) view.setUint8(offset + i, str.charCodeAt(i))
}
