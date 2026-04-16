import { useState, useEffect, useRef } from 'react'
import { useChat } from '../hooks/useChat.js'
import { ChatMessage } from './ChatMessage.jsx'

export function ChatPanel() {
  const { chatMessages, sendMessage } = useChat()
  const [input, setInput] = useState('')
  const [sending, setSending] = useState(false)
  const bottomRef = useRef(null)
  const textareaRef = useRef(null)

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: 'smooth' })
  }, [chatMessages])

  const submit = async () => {
    const q = input.trim()
    if (!q || sending) return
    setInput('')
    setSending(true)
    await sendMessage(q)
    setSending(false)
  }

  const onKeyDown = e => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault()
      submit()
    }
  }

  return (
    <div className="panel chat-panel">
      <div className="panel-header">
        <span className="panel-title">Chat</span>
        {chatMessages.length > 0 && (
          <span className="msg-count">{chatMessages.length} messages</span>
        )}
      </div>

      <div className="panel-body chat-body">
        {chatMessages.length === 0 && (
          <div className="empty-hint">
            Click a suggestion card or type a question below.
          </div>
        )}
        {chatMessages.map(msg => (
          <ChatMessage key={msg.id} message={msg} />
        ))}
        <div ref={bottomRef} />
      </div>

      <div className="chat-input-row">
        <textarea
          ref={textareaRef}
          className="chat-textarea"
          value={input}
          onChange={e => setInput(e.target.value)}
          onKeyDown={onKeyDown}
          placeholder="Ask anything about the conversation… (Enter to send)"
          rows={2}
          disabled={sending}
        />
        <button
          className={`btn-send ${sending ? 'btn-send--loading' : ''}`}
          onClick={submit}
          disabled={sending || !input.trim()}
        >
          {sending ? '…' : '↑'}
        </button>
      </div>
    </div>
  )
}
