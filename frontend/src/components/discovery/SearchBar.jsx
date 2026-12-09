// Search and Filters share one underline, so they read as one tool.
function SearchBar({ search, onSearchChange, activeFilterCount, isPanelOpen, onTogglePanel, panelId, buttonRef }) {
  return (
    <div role="search" className="flex w-full items-center border-b border-stone-400 focus-within:border-brand md:max-w-xl">
      <label className="block min-w-0 flex-1">
        <span className="sr-only">Search listings</span>
        <input
          type="search"
          value={search}
          onChange={(event) => onSearchChange(event.target.value)}
          placeholder="Search listings"
          className="min-h-11 w-full bg-transparent py-2 font-serif text-xl caret-brand placeholder:text-muted focus-visible:outline-3 focus-visible:outline-offset-2 focus-visible:outline-brand"
        />
      </label>
      {/* On phones only the icon shows, so aria-label gives the button its name. */}
      <button
        type="button"
        ref={buttonRef}
        aria-label={activeFilterCount > 0 ? `Filters, ${activeFilterCount} active` : 'Filters'}
        aria-expanded={isPanelOpen}
        aria-controls={panelId}
        onClick={onTogglePanel}
        className="relative flex h-11 min-w-11 shrink-0 cursor-pointer items-center justify-center gap-2 rounded-t-lg font-serif text-lg hover:bg-line/70 focus-visible:outline-3 focus-visible:-outline-offset-3 focus-visible:outline-brand aria-expanded:bg-line/70 md:px-3"
      >
        <svg aria-hidden="true" viewBox="0 0 24 24" className="size-5 shrink-0 fill-none stroke-current stroke-2">
          <path strokeLinecap="round" d="M4 7h9m4 0h3M4 17h3m4 0h9M15 5v4M9 15v4" />
        </svg>
        <span className="hidden md:inline">Filters</span>
        {activeFilterCount > 0 && (
          <span className="absolute top-0.5 right-0.5 flex size-5 items-center justify-center rounded-full bg-brand font-sans text-xs font-semibold text-white md:static">
            {activeFilterCount}
          </span>
        )}
      </button>
    </div>
  )
}

export default SearchBar
