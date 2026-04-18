import { groqFetch } from './groq.js'

export async function generateSuggestions(transcript, { prompt, model, previousBatches = [], chatMessages = [] }) {
  const previousText = previousBatches.length
    ? previousBatches
        .slice(0, 2)
        .flatMap(b => b.suggestions.map(s => `- [${s.type}] ${s.preview}`))
        .join('\n')
    : 'None yet.'

  const chatText = chatMessages.length
    ? chatMessages
        .slice(-6)
        .map(m => `${m.role === 'user' ? 'User' : 'Assistant'}: ${m.content.slice(0, 120)}`)
        .join('\n')
    : 'None yet.'

  // Use a function as replacement to prevent $ in content being interpreted as special patterns
  const filledPrompt = prompt
    .replace('{transcript}', () => transcript)
    .replace(/\{previous_suggestions\}/g, () => previousText)
    .replace(/\{chat_history\}/g, () => chatText)

  const res = await groqFetch('/chat/completions', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      model,
      messages: [
        {
          role: 'system',
          content: 'You are a conversation intelligence assistant. You MUST respond with ONLY a valid JSON array — no explanation, no markdown, no preamble. The array must contain exactly 3 objects each with keys: type, urgency, preview, detail_prompt.',
        },
        { role: 'user', content: filledPrompt },
      ],
      temperature: 0.5,
      max_tokens: 1400,
    }),
  })

  const data = await res.json()
  const raw = data.choices?.[0]?.message?.content || ''

  if (!raw) return []

  const tryParse = (text) => {
    const clean = text.replace(/^```(?:json)?\s*/m, '').replace(/\s*```$/m, '').trim()
    const parsed = JSON.parse(clean)
    if (!Array.isArray(parsed)) throw new Error('Not an array')
    return parsed.slice(0, 3)
  }

  try {
    const result = tryParse(raw)
    if (result.length === 0) return []  // Step 0 fired — transcript was too sparse
    return result
  } catch (firstErr) {
    console.warn('[Suggestions] First parse failed, retrying with repair prompt:', firstErr.message)

    const repair = await groqFetch('/chat/completions', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        model,
        messages: [
          {
            role: 'system',
            content: 'Fix the following malformed JSON so it is a valid JSON array of exactly 3 objects each with keys: type, urgency, preview, detail_prompt. Output ONLY the fixed JSON array — nothing else.',
          },
          { role: 'user', content: raw },
        ],
        temperature: 0,
        max_tokens: 1400,
      }),
    })

    const repairData = await repair.json()
    const repairRaw = repairData.choices?.[0]?.message?.content || ''
    try {
      return tryParse(repairRaw)
    } catch (secondErr) {
      console.error('[Suggestions] Repair parse also failed:', repairRaw, secondErr)
      throw new Error(`Failed to parse suggestions after repair: ${secondErr.message}`)
    }
  }
}
