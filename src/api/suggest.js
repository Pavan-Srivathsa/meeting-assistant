import { groqFetch } from './groq.js'

/**
 * Generates 3 context-aware suggestions from a transcript window.
 * Returns an array of { type, preview, detail_prompt } objects.
 */
export async function generateSuggestions(transcript, { prompt, model }) {
  const filledPrompt = prompt.replace('{transcript}', transcript)

  const res = await groqFetch('/chat/completions', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      model,
      messages: [{ role: 'user', content: filledPrompt }],
      temperature: 0.65,
      max_tokens: 1200,
    }),
  })

  const data = await res.json()
  const raw = data.choices?.[0]?.message?.content || '[]'

  try {
    // Strip any accidental markdown fences before parsing
    const clean = raw.replace(/^```(?:json)?\n?/m, '').replace(/\n?```$/m, '').trim()
    const parsed = JSON.parse(clean)
    if (!Array.isArray(parsed)) throw new Error('Not an array')
    return parsed.slice(0, 3) // enforce max 3
  } catch (err) {
    console.error('Failed to parse suggestions:', raw, err)
    return []
  }
}
