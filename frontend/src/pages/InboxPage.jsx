import { useEffect, useState } from 'react'
import { getConversations } from '../api/conversations'
import AppLayout from '../components/AppLayout'
import ConversationList from '../components/messages/ConversationList'
import { sampleConversations } from '../sample/messages'

export default function InboxPage() {
  // Sample data here is removed when the screen is connected to the API.
  // Starts on the sample list. The real list replaces it as soon as the server answers.
  const [conversations, setConversations] = useState(sampleConversations)

  useEffect(() => {
    let isActive = true

    async function loadConversations() {
      try {
        const list = await getConversations()
        if (isActive) setConversations(list)
      } catch {
        // The sample list stays on screen until the messages routes are connected.
      }
    }

    loadConversations()
    // The cleanup runs when the page is left, so a late answer is ignored.
    return () => {
      isActive = false
    }
  }, [])

  return (
    <AppLayout>
      {/* Wide screens keep room on the right for a chat. Phones show only the list. */}
      <div className="md:grid md:grid-cols-[20rem_1fr] md:gap-8">
        <div>
          <h1 className="mb-4 font-serif text-4xl tracking-tight">Messages</h1>
          <ConversationList conversations={conversations} />
        </div>
        {conversations.length > 0 && (
          <p className="hidden border-l border-line py-24 text-center text-muted md:block">Choose a conversation to read it.</p>
        )}
      </div>
    </AppLayout>
  )
}
