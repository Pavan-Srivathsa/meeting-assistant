import { groqFetch } from './groq.js'

export async function generateSessionTitle(chatMessages, transcriptChunks = []) {
  const userMessages = chatMessages.filter(m => m.role === 'user').slice(0, 3)

  // Build the content to summarize — prefer chat, fall back to transcript
  let content = userMessages.map(m => m.content).join('\n').trim()
  if (!content) {
    content = transcriptChunks.slice(0, 5).map(c => c.text).join(' ').slice(0, 400).trim()
  }
  if (!content) return 'Untitled Session'

  const fallback = content.slice(0, 50)

  try {
    const res = await groqFetch('/chat/completions', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        model: 'llama-3.1-8b-instant',
        messages: [
          {
            role: 'system',
            content: 'Generate a 3-5 word title summarizing this content. Reply with ONLY the title, no punctuation, no quotes.',
          },
          { role: 'user', content },
        ],
        max_tokens: 20,
        temperature: 0.3,
      }),
    })
    const data = await res.json()
    return data.choices?.[0]?.message?.content?.trim() || fallback
  } catch {
    return fallback
  }
}
