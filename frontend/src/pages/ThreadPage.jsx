import { useEffect, useRef, useState } from 'react'
import { useParams } from 'react-router'
import { getConversation, getConversations, sendMessage } from '../api/conversations'
import AppLayout from '../components/AppLayout'
import ErrorMessage from '../components/ErrorMessage'
import ConversationList from '../components/messages/ConversationList'
import MessageComposer from '../components/messages/MessageComposer'
import MessageList from '../components/messages/MessageList'
import ThreadHeader from '../components/messages/ThreadHeader'
import Spinner from '../components/Spinner'
import { sampleConversations, sampleMessages } from '../sample/messages'
import NotFoundPage from './NotFoundPage'

const pollEveryMs = 5000

// The sample chat with its messages, until the server's answer replaces it.
// Sample data in the inbox and thread is removed when the screens are connected to the API.
function findSampleConversation(id) {
  const conversation = sampleConversations.find((item) => String(item.id) === id)
  return conversation ? { ...conversation, messages: sampleMessages[conversation.id] ?? [] } : null
}

function Thread({ id }) {
  const [conversation, setConversation] = useState(() => findSampleConversation(id))
  const [conversations, setConversations] = useState(sampleConversations)
  const [isMissing, setIsMissing] = useState(false)
  const [loadFailed, setLoadFailed] = useState(false)
  const [reloadCount, setReloadCount] = useState(0)
  const endOfMessages = useRef(null)
  // Messages sent from this screen. A poll that started before a send may not list them yet.
  const sentMessages = useRef([])

  // Asks for the chat now and then every 5 seconds while the tab is visible.
  useEffect(() => {
    let isActive = true

    async function loadConversation() {
      try {
        const data = await getConversation(id)
        if (!isActive) return
        // Add back any sent message the answer does not list yet, matched by id.
        const missing = sentMessages.current.filter((sent) => !data.messages.some((m) => m.id === sent.id))
        setConversation({ ...data, messages: [...data.messages, ...missing] })
        setLoadFailed(false)
      } catch (error) {
        if (!isActive) return
        if ([403, 404].includes(error.response?.status)) {
          setIsMissing(true)
          return
        }
        // A failed poll keeps what is already on screen.
        setLoadFailed(true)
      }
    }

    function loadWhenVisible() {
      if (!document.hidden) loadConversation()
    }

    loadConversation()
    const timer = setInterval(loadWhenVisible, pollEveryMs)
    // Coming back to the tab refreshes at once instead of waiting for the next tick.
    document.addEventListener('visibilitychange', loadWhenVisible)

    return () => {
      isActive = false
      clearInterval(timer)
      document.removeEventListener('visibilitychange', loadWhenVisible)
    }
  }, [id, reloadCount])

  // The list beside the chat loads once.
  useEffect(() => {
    let isActive = true
    getConversations()
      .then((list) => {
        if (isActive) setConversations(list)
      })
      .catch(() => {})
    return () => {
      isActive = false
    }
  }, [])

  const messageCount = conversation?.messages.length ?? 0
  useEffect(() => {
    // Scrolls the newest message into view. Runs again whenever the count changes.
    endOfMessages.current?.scrollIntoView?.({ block: 'end' })
  }, [messageCount])

  async function handleSend(body) {
    const message = await sendMessage(id, body)
    sentMessages.current.push(message)
    setConversation((current) => ({ ...current, messages: [...current.messages, message] }))
  }

  if (isMissing) return <NotFoundPage />

  if (!conversation) {
    return (
      <AppLayout>
        {loadFailed ? (
          <ErrorMessage message="Could not load this chat." onRetry={() => setReloadCount(reloadCount + 1)} />
        ) : (
          <Spinner label="Loading chat" />
        )}
      </AppLayout>
    )
  }

  return (
    <AppLayout>
      <div className="md:grid md:grid-cols-[20rem_1fr] md:gap-8">
        {/* The list sits beside the chat on wide screens only. */}
        <aside aria-label="Conversations" className="hidden md:block">
          <h2 className="mb-4 font-serif text-4xl tracking-tight">Messages</h2>
          <ConversationList conversations={conversations} currentId={conversation.id} />
        </aside>

        <div className="min-w-0 md:border-l md:border-line md:pl-8">
          <ThreadHeader conversation={conversation} />
          <MessageList messages={conversation.messages} />
          <div ref={endOfMessages} />
          {loadFailed && <p role="status" className="pb-3 text-sm text-muted">Could not refresh. Trying again soon.</p>}
          <MessageComposer onSend={handleSend} />
        </div>
      </div>
    </AppLayout>
  )
}

export default function ThreadPage() {
  // The ":id" part of the address, always as text.
  const { id } = useParams()

  // "key" starts the chat fresh when the address changes to another conversation.
  return <Thread key={id} id={id} />
}
