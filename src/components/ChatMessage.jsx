export function ChatMessage({ message }) {
  const isUser = message.role === 'user'

  return (
    <div className={`chat-msg chat-msg--${isUser ? 'user' : 'ai'}`}>
      <div className="msg-role">{isUser ? 'You' : 'Assistant'}</div>
      <div className="msg-content">
        {message.content || (message.streaming ? '' : '…')}
        {message.streaming && <span className="stream-cursor" />}
      </div>
      <div className="msg-ts">{fmtTime(message.timestamp)}</div>
    </div>
  )
}

function fmtTime(ts) {
  return new Date(ts).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })
}
