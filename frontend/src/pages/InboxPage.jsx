import AppLayout from '../components/AppLayout'
import ConversationList from '../components/messages/ConversationList'
import { sampleConversations } from '../sample/messages'

export default function InboxPage() {
  return (
    <AppLayout>
      {/* Wide screens keep room on the right for a chat. Phones show only the list. */}
      <div className="md:grid md:grid-cols-[20rem_1fr] md:gap-8">
        <div>
          <h1 className="mb-4 font-serif text-4xl tracking-tight">Messages</h1>
          <ConversationList conversations={sampleConversations} />
        </div>
        {sampleConversations.length > 0 && (
          <p className="hidden border-l border-line py-24 text-center text-muted md:block">Choose a conversation to read it.</p>
        )}
      </div>
    </AppLayout>
  )
}
