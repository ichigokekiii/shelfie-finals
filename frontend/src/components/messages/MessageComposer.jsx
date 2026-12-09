import Button from '../Button'

// The box for writing a reply. It is switched off until sending is built.
function MessageComposer() {
  return (
    <form className="border-t border-line pt-4">
      <div className="flex items-end gap-3">
        <label htmlFor="message" className="sr-only">Message</label>
        <textarea
          id="message"
          rows="2"
          disabled
          placeholder="Ask about pickup or condition"
          aria-describedby="send-note"
          className="min-w-0 flex-1 resize-none rounded-xl border border-stone-500 bg-transparent px-4 py-2 disabled:cursor-not-allowed disabled:border-line"
        />
        <Button type="submit" disabled>Send</Button>
      </div>
      <p id="send-note" className="mt-2 text-sm text-muted">Sending messages is not available yet.</p>
    </form>
  )
}

export default MessageComposer
