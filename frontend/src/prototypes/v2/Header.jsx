const navButton =
  'min-h-11 rounded-full px-2 text-sm font-semibold hover:text-brand focus-visible:outline-3 focus-visible:outline-offset-2 focus-visible:outline-brand sm:px-3 sm:text-base'

// "children" is whatever a screen puts between the wordmark and the menu, such as the search box.
function Header({ children }) {
  return (
    <header className="flex flex-wrap items-center gap-x-6 gap-y-2 border-b border-stone-900 py-3">
      <p className="font-serif text-2xl font-bold tracking-tight sm:text-3xl">Shelfie</p>
      {/* On phones the search box moves to its own line below the menu. */}
      {children && <div className="order-last w-full md:order-none md:w-auto md:flex-1">{children}</div>}
      <nav aria-label="Main" className="ml-auto flex items-center gap-1 sm:gap-2">
        <button type="button" className={navButton}>
          Messages
        </button>
        <button type="button" className={navButton}>
          Account
        </button>
        <button
          type="button"
          className="min-h-11 rounded-full bg-brand px-5 font-semibold text-white hover:bg-stone-900 focus-visible:outline-3 focus-visible:outline-offset-2 focus-visible:outline-brand sm:px-7"
        >
          Sell
        </button>
      </nav>
    </header>
  )
}

export default Header
