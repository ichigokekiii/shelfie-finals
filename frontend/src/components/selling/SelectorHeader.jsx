// The page title.
function SelectorHeader() {
  return (
    <>
      <div className="flex flex-wrap items-baseline gap-x-4 gap-y-1">
        <h1 className="font-serif text-3xl leading-none tracking-tight sm:text-4xl">New listing</h1>
        <p className="text-muted">Step 1 of 2: Select items</p>
      </div>
    </>
  )
}

export default SelectorHeader
