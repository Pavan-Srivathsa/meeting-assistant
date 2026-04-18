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
    getChatTranscript,
    getFullTranscript,
    settings,
  } = useSessionStore()

  // mode: 'chat' (default) uses chatPrompt + chatContextSecs window
  //       'detail' uses detailPrompt + full transcript for maximum context
  const sendMessage = useCallback(async (question, mode = 'chat') => {
    if (!question?.trim()) return

    const transcript = mode === 'detail'
      ? getFullTranscript()
      : getChatTranscript()

    const systemPrompt = mode === 'detail'
      ? settings.detailPrompt
      : settings.chatPrompt

    addUserMessage(question.trim())
    const msgId = addAssistantPlaceholder()

    await streamChat({
      transcript,
      question: question.trim(),
      systemPrompt,
      model: settings.model,
      onToken: (token) => appendToMessage(msgId, token),
      onDone: () => finalizeMessage(msgId),
      onError: (err) => {
        appendToMessage(msgId, `\n\n⚠ Error: ${err.message}`)
        finalizeMessage(msgId)
      },
    })
  }, [getChatTranscript, getFullTranscript, addUserMessage, addAssistantPlaceholder, appendToMessage, finalizeMessage, settings])

  return { chatMessages, sendMessage }
}
