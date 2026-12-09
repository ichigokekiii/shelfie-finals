import { useState } from 'react'
import Button from '../Button'
import { checkMessage } from './messageRules'

// The box for writing a message. "onSend" gets the text and returns a promise.
// The text stays in the box until sending works, so a failure loses nothing.
function MessageComposer({ onSend, label = 'Message', buttonLabel = 'Send', placeholder = 'Ask about pickup or condition', autoFocus = false }) {
  const [body, setBody] = useState('')
  const [error, setError] = useState('')
  const [isSending, setIsSending] = useState(false)

  async function handleSubmit(event) {
    event.preventDefault()
    const problem = checkMessage(body)
    if (problem) {
      setError(problem)
      return
    }

    setError('')
    setIsSending(true)
    try {
      await onSend(body.trim())
      setBody('')
    } catch (sendError) {
      const fieldErrors = sendError.response?.data?.errors?.body
      setError(fieldErrors?.[0] ?? 'Could not send your message. Try again.')
    } finally {
      setIsSending(false)
    }
  }

  return (
    <form onSubmit={handleSubmit} noValidate className="border-t border-line pt-4">
      <div className="flex items-end gap-3">
        <label htmlFor="message" className="sr-only">{label}</label>
        <textarea
          id="message"
          rows="2"
          autoFocus={autoFocus}
          value={body}
          onChange={(event) => setBody(event.target.value)}
          placeholder={placeholder}
          aria-invalid={error ? true : undefined}
          aria-describedby={error ? 'message-error' : undefined}
          className="min-w-0 flex-1 resize-none rounded-xl border border-stone-500 bg-transparent px-4 py-2 focus-visible:outline-3 focus-visible:outline-offset-2 focus-visible:outline-brand aria-invalid:border-danger"
        />
        <Button type="submit" disabled={isSending}>{isSending ? 'Sending' : buttonLabel}</Button>
      </div>
      {error && <p id="message-error" role="alert" className="mt-2 text-sm text-danger">{error}</p>}
    </form>
  )
}

export default MessageComposer
