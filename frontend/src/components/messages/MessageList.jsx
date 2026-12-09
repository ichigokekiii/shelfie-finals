import { formatDay, formatTime } from './formatDate'

// "messages" come oldest first.
function MessageList({ messages }) {
  if (messages.length === 0) {
    return <p className="py-10 text-center text-muted">No messages in this chat yet.</p>
  }

  return (
    <ol aria-label="Messages in this chat" className="space-y-3 py-6">
      {messages.map((message, index) => {
        const day = formatDay(message.created_at)
        // A date line appears only above the first message of each day.
        const isNewDay = index === 0 || day !== formatDay(messages[index - 1].created_at)

        return (
          <li key={message.id}>
            {isNewDay && <p className="py-2 text-center text-sm text-muted">{day}</p>}
            <div className={`flex flex-col ${message.is_mine ? 'items-end' : 'items-start'}`}>
              <p className={`max-w-[80%] rounded-xl px-4 py-3 whitespace-pre-wrap wrap-anywhere ${message.is_mine ? 'bg-brand/10' : 'bg-line/70'}`}>
                <span className="sr-only">{message.is_mine ? 'You: ' : 'Them: '}</span>
                {message.body}
              </p>
              <p className="mt-1 text-sm text-muted">{formatTime(message.created_at)}</p>
            </div>
          </li>
        )
      })}
    </ol>
  )
}

export default MessageList
