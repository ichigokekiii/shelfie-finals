// Shown when there is nothing to list. "action" is a button or link that helps the user move on.
// "headingLevel" is "h1" when this is the whole page. A capitalised variable can be used as a tag.
function EmptyState({ title, message, action, headingLevel: Heading = 'h2' }) {
  return (
    <div className="py-16 text-center sm:py-24">
      <Heading className="font-serif text-4xl tracking-tight text-balance sm:text-5xl">{title}</Heading>
      {message && <p className="mt-4 text-lg text-muted">{message}</p>}
      {action && <div className="mt-8">{action}</div>}
    </div>
  )
}

export default EmptyState
