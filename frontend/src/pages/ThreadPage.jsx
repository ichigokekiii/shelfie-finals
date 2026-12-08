import { useParams } from 'react-router'
import AppLayout from '../components/AppLayout'
import ConversationList from '../components/messages/ConversationList'
import MessageComposer from '../components/messages/MessageComposer'
import MessageList from '../components/messages/MessageList'
import ThreadHeader from '../components/messages/ThreadHeader'
import { sampleConversations, sampleMessages } from '../sample/messages'
import NotFoundPage from './NotFoundPage'

export default function ThreadPage() {
  // The ":id" part of the address. It is text, so turn it into a number.
  const { id } = useParams()
  const conversation = sampleConversations.find((item) => item.id === Number(id))

  if (!conversation) {
    return <NotFoundPage />
  }

  return (
    <AppLayout>
      <div className="md:grid md:grid-cols-[20rem_1fr] md:gap-8">
        {/* The list sits beside the chat on wide screens only. */}
        <aside aria-label="Conversations" className="hidden md:block">
          <h2 className="mb-4 font-serif text-4xl tracking-tight">Messages</h2>
          <ConversationList conversations={sampleConversations} currentId={conversation.id} />
        </aside>

        <div className="min-w-0 md:border-l md:border-line md:pl-8">
          <ThreadHeader conversation={conversation} />
          <MessageList messages={sampleMessages[conversation.id] ?? []} />
          <MessageComposer />
        </div>
      </div>
    </AppLayout>
  )
}
