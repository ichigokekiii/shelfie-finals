import { useEffect, useState } from 'react'
import { getConversations } from '../api/conversations'
import AppLayout from '../components/AppLayout'
import ErrorMessage from '../components/ErrorMessage'
import ConversationList from '../components/messages/ConversationList'
import Spinner from '../components/Spinner'

export default function InboxPage() {
  // null means the list has not arrived yet.
  const [conversations, setConversations] = useState(null)
  const [loadFailed, setLoadFailed] = useState(false)
  const [reloadCount, setReloadCount] = useState(0)

  useEffect(() => {
    let isActive = true

    async function loadConversations() {
      try {
        const list = await getConversations()
        if (!isActive) return
        setConversations(list)
        setLoadFailed(false)
      } catch {
        if (isActive) setLoadFailed(true)
      }
    }

    loadConversations()
    // The cleanup runs when the page is left, so a late answer is ignored.
    return () => {
      isActive = false
    }
  }, [reloadCount])

  function retry() {
    setLoadFailed(false)
    setReloadCount(reloadCount + 1)
  }

  let content = <Spinner label="Loading messages" />
  if (loadFailed) {
    content = <ErrorMessage message="Could not load your messages." onRetry={retry} />
  } else if (conversations) {
    content = <ConversationList conversations={conversations} />
  }

  return (
    <AppLayout>
      {/* Wide screens keep room on the right for a chat. Phones show only the list. */}
      <div className="md:grid md:grid-cols-[20rem_1fr] md:gap-8">
        <div>
          <h1 className="mb-4 font-serif text-4xl tracking-tight">Messages</h1>
          {content}
        </div>
        {conversations?.length > 0 && (
          <p className="hidden border-l border-line py-24 text-center text-muted md:block">Choose a conversation to read it.</p>
        )}
      </div>
    </AppLayout>
  )
}
