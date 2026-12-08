// Shown when there is nothing to list. "action" is a button or link that helps the user move on.
function EmptyState({ title, message, action }) {
  return (
    <div className="py-16 text-center sm:py-24">
      <h2 className="font-serif text-4xl tracking-tight text-balance sm:text-5xl">{title}</h2>
      {message && <p className="mt-4 text-lg text-muted">{message}</p>}
      {action && <div className="mt-8">{action}</div>}
    </div>
  )
}

export default EmptyState
