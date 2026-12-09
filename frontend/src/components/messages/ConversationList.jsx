import { Link } from 'react-router'
import EmptyState from '../EmptyState'
import Avatar from '../Avatar'
import { primaryLink } from '../linkStyles'
import { formatShortDay } from './formatDate'

// "currentId" is the conversation that is open beside the list, if any.
function ConversationList({ conversations, currentId }) {
  if (conversations.length === 0) {
    return (
      <EmptyState
        title="No messages yet"
        message="Message a seller from any listing and the chat shows up here."
        action={<Link to="/browse" className={primaryLink}>Browse listings</Link>}
      />
    )
  }

  return (
    <ul>
      {conversations.map((conversation) => (
        <li key={conversation.id} className="border-b border-line">
          <Link
            to={`/messages/${conversation.id}`}
            aria-current={conversation.id === currentId ? 'page' : undefined}
            className="flex items-center gap-3 rounded-lg px-2 py-4 hover:bg-line/50 focus-visible:outline-3 focus-visible:-outline-offset-3 focus-visible:outline-brand aria-[current=page]:bg-brand/10"
          >
            <Avatar person={conversation.other_user} />
            <span className="min-w-0 flex-1">
              <span className="flex items-baseline justify-between gap-2">
                <span className="truncate font-semibold">{conversation.other_user.name}</span>
                <span className="shrink-0 text-sm text-muted">{conversation.last_message && formatShortDay(conversation.last_message.created_at)}</span>
              </span>
              <span className="block truncate text-muted">{conversation.last_message?.body}</span>
            </span>
            {conversation.listing.image_url ? (
              <img src={conversation.listing.image_url} alt={conversation.listing.title} className="size-12 shrink-0 overflow-hidden rounded-lg bg-line object-cover text-xs" />
            ) : (
              <span aria-hidden="true" className="size-12 shrink-0 rounded-lg bg-line" />
            )}
          </Link>
        </li>
      ))}
    </ul>
  )
}

export default ConversationList
