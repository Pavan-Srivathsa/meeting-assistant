const GROQ_BASE = 'https://api.groq.com/openai/v1'

export function getApiKey() {
  return localStorage.getItem('groq_api_key') || ''
}

export function setApiKey(key) {
  localStorage.setItem('groq_api_key', key)
}

/**
 * Authenticated fetch to Groq. Throws with a clean message on failure.
 */
export async function groqFetch(endpoint, options = {}) {
  const apiKey = getApiKey()
  if (!apiKey) {
    throw new Error('No API key configured. Open Settings and paste your Groq API key.')
  }

  const res = await fetch(`${GROQ_BASE}${endpoint}`, {
    ...options,
    headers: {
      Authorization: `Bearer ${apiKey}`,
      ...options.headers,
    },
  })

  if (!res.ok) {
    let message = `Groq API error ${res.status}`
    try {
      const body = await res.json()
      message = body?.error?.message || message
    } catch {
      // ignore parse error
    }
    throw new Error(message)
  }

  return res
}
