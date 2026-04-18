import { groqFetch } from './groq.js'

const MAX_BYTES = 24 * 1024 * 1024  // 24MB — just under Groq's 25MB limit
const WAV_HEADER_BYTES = 44

/**
 * Transcribes an uploaded audio File of any format.
 * - Files ≤ 24MB: sent directly to Whisper.
 * - Files > 24MB: decoded via Web Audio API, split into 24MB WAV chunks,
 *   each transcribed sequentially.
 *
 * @param {File} file
 * @param {(text: string, chunkIndex: number, totalChunks: number) => void} onChunk
 * @param {AbortSignal} [signal]
 */
export async function transcribeFile(file, onChunk, signal) {
  if (file.size <= MAX_BYTES) {
    const text = await transcribeBlob(file, file.name, signal)
    if (text) onChunk(text, 1, 1)
    return
  }

  // Large file: decode then split into 24MB WAV chunks
  const arrayBuffer = await file.arrayBuffer()

  if (signal?.aborted) throw new DOMException('Aborted', 'AbortError')

  const audioCtx = new AudioContext()
  let audioBuffer
  try {
    audioBuffer = await audioCtx.decodeAudioData(arrayBuffer)
  } finally {
    await audioCtx.close()
  }

  const { sampleRate, numberOfChannels: numChannels, length: totalSamples } = audioBuffer
  const bytesPerSample = 2 // 16-bit PCM
  const samplesPerChunk = Math.floor((MAX_BYTES - WAV_HEADER_BYTES) / (numChannels * bytesPerSample))
  const totalChunks = Math.ceil(totalSamples / samplesPerChunk)

  for (let i = 0; i < totalChunks; i++) {
    if (signal?.aborted) throw new DOMException('Aborted', 'AbortError')

    const offset = i * samplesPerChunk
    const length = Math.min(samplesPerChunk, totalSamples - offset)

    const channels = []
    for (let ch = 0; ch < numChannels; ch++) {
      channels.push(audioBuffer.getChannelData(ch).subarray(offset, offset + length))
    }

    const wavBlob = channelsToWav(channels, sampleRate)
    const text = await transcribeBlob(wavBlob, `chunk-${i + 1}.wav`, signal)
    if (text) onChunk(text, i + 1, totalChunks)
  }
}

async function transcribeBlob(blob, filename, signal) {
  if (!blob || blob.size < 2000) return ''

  const formData = new FormData()
  formData.append('file', blob, filename)
  formData.append('model', 'whisper-large-v3')
  formData.append('response_format', 'json')
  formData.append('language', 'en')

  const res = await groqFetch('/audio/transcriptions', {
    method: 'POST',
    body: formData,
    signal,
  })

  const data = await res.json()
  return data.text?.trim() || ''
}

function channelsToWav(channels, sampleRate) {
  const numChannels = channels.length
  const numSamples = channels[0].length
  const bitsPerSample = 16
  const bytesPerSample = bitsPerSample / 8
  const blockAlign = numChannels * bytesPerSample
  const dataSize = numSamples * blockAlign
  const buffer = new ArrayBuffer(44 + dataSize)
  const view = new DataView(buffer)

  writeStr(view, 0,  'RIFF')
  view.setUint32(4,  36 + dataSize, true)
  writeStr(view, 8,  'WAVE')
  writeStr(view, 12, 'fmt ')
  view.setUint32(16, 16, true)
  view.setUint16(20, 1, true)
  view.setUint16(22, numChannels, true)
  view.setUint32(24, sampleRate, true)
  view.setUint32(28, sampleRate * blockAlign, true)
  view.setUint16(32, blockAlign, true)
  view.setUint16(34, bitsPerSample, true)
  writeStr(view, 36, 'data')
  view.setUint32(40, dataSize, true)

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
