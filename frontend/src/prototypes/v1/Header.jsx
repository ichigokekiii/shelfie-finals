// The compact header shared by both V1 screens.
// "children" is whatever a screen puts between the opening and closing tags.
function Header({ children }) {
  const iconButton =
    'flex size-11 items-center justify-center rounded-full hover:bg-stone-200/70 focus-visible:outline-2 focus-visible:outline-brand'

  return (
    <header className="flex flex-wrap items-center gap-x-6 gap-y-2 border-b border-stone-200 px-4 py-3 sm:px-6">
      <p className="font-serif text-3xl font-bold tracking-tight text-brand">Shelfie</p>

      {/* On phones this drops to its own full-width row. */}
      <div className="order-last w-full sm:order-none sm:w-auto sm:flex-1">{children}</div>

      <div className="ml-auto flex items-center gap-1">
        <button type="button" aria-label="Messages" className={iconButton}>
          <svg aria-hidden="true" viewBox="0 0 24 24" className="size-6 fill-none stroke-current stroke-2">
            <path strokeLinejoin="round" d="M12 4a8 8 0 0 0-7 12l-1 4 4-1a8 8 0 1 0 4-15Z" />
          </svg>
        </button>

        <button type="button" aria-label="Account: Mia" className={`${iconButton} md:w-auto md:gap-2 md:px-1 md:pr-3`}>
          <span aria-hidden="true" className="flex size-9 items-center justify-center rounded-full bg-brand font-semibold text-white">
            M
          </span>
          <span className="hidden text-sm font-medium md:inline">Mia</span>
        </button>
      </div>
    </header>
  )
}

export default Header
