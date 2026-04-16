import { getApiKey } from './groq.js'

/**
 * Streams a chat response from Groq.
 * Calls onToken for each new text chunk, onDone when complete, onError on failure.
 */
export async function streamChat({ transcript, question, systemPrompt, model, onToken, onDone, onError }) {
  const apiKey = getApiKey()
  if (!apiKey) {
    onError(new Error('No API key configured.'))
    return
  }

  const filledSystem = systemPrompt.replace('{transcript}', transcript || '(no transcript yet)')

  let res
  try {
    res = await fetch('https://api.groq.com/openai/v1/chat/completions', {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${apiKey}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        model,
        messages: [
          { role: 'system', content: filledSystem },
          { role: 'user', content: question },
        ],
        temperature: 0.5,
        max_tokens: 1500,
        stream: true,
      }),
    })
  } catch (err) {
    onError(err)
    return
  }

  if (!res.ok) {
    let message = `Chat error ${res.status}`
    try {
      const body = await res.json()
      message = body?.error?.message || message
    } catch { /* ignore */ }
    onError(new Error(message))
    return
  }

  const reader = res.body.getReader()
  const decoder = new TextDecoder()
  let buffer = ''

  try {
    while (true) {
      const { done, value } = await reader.read()
      if (done) break

      buffer += decoder.decode(value, { stream: true })
      const lines = buffer.split('\n')
      buffer = lines.pop() // hold incomplete last line

      for (const line of lines) {
        const trimmed = line.trim()
        if (!trimmed || trimmed === 'data: [DONE]') continue
        if (!trimmed.startsWith('data: ')) continue

        try {
          const json = JSON.parse(trimmed.slice(6))
          const token = json.choices?.[0]?.delta?.content
          if (token) onToken(token)
        } catch {
          // skip malformed SSE lines
        }
      }
    }
  } catch (err) {
    onError(err)
    return
  }

  onDone()
}
