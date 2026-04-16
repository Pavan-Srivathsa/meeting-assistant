import { useCallback } from 'react'
import { useSessionStore } from '../store/sessionStore.js'
import { streamChat } from '../api/chat.js'

export function useChat() {
  const {
    chatMessages,
    addUserMessage,
    addAssistantPlaceholder,
    appendToMessage,
    finalizeMessage,
    getFullTranscript,
    settings,
  } = useSessionStore()

  const sendMessage = useCallback(async (question) => {
    if (!question?.trim()) return

    const transcript = getFullTranscript()
    addUserMessage(question.trim())
    const msgId = addAssistantPlaceholder()

    await streamChat({
      transcript,
      question: question.trim(),
      systemPrompt: settings.chatPrompt,
      model: settings.model,
      onToken: (token) => appendToMessage(msgId, token),
      onDone: () => finalizeMessage(msgId),
      onError: (err) => {
        appendToMessage(msgId, `\n\n⚠ Error: ${err.message}`)
        finalizeMessage(msgId)
      },
    })
  }, [getFullTranscript, addUserMessage, addAssistantPlaceholder, appendToMessage, finalizeMessage, settings])

  return { chatMessages, sendMessage }
}
