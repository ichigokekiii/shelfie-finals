// The page title and the sample-photo note.
function SelectorHeader() {
  return (
    <>
      <div className="flex flex-wrap items-baseline gap-x-4 gap-y-1">
        <h1 className="font-serif text-3xl leading-none tracking-tight sm:text-4xl">New listing</h1>
        <p className="text-muted">Step 1 of 2: Select items</p>
      </div>
      <p className="mt-2 text-sm text-muted">This is a sample drawing with made-up items, not your photo.</p>
    </>
  )
}

export default SelectorHeader
