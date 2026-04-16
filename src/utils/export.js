/**
 * Serializes the full session to a JSON string for download.
 * Includes transcript chunks, all suggestion batches, and full chat history.
 */
export function exportSession({ transcriptChunks, suggestionBatches, chatMessages }) {
  const session = {
    exported_at: new Date().toISOString(),
    transcript: transcriptChunks.map(c => ({
      timestamp: new Date(c.timestamp).toISOString(),
      text: c.text,
    })),
    suggestion_batches: [...suggestionBatches].reverse().map(b => ({
      timestamp: new Date(b.timestamp).toISOString(),
      suggestions: b.suggestions.map(s => ({
        type: s.type,
        preview: s.preview,
        detail_prompt: s.detail_prompt,
      })),
    })),
    chat_history: chatMessages.map(m => ({
      timestamp: new Date(m.timestamp).toISOString(),
      role: m.role,
      content: m.content,
    })),
  }
  return JSON.stringify(session, null, 2)
}
