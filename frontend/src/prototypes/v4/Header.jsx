import { useId, useState } from 'react'

const navButton =
  'min-h-11 rounded-full px-3 font-semibold hover:text-brand focus-visible:outline-3 focus-visible:outline-offset-2 focus-visible:outline-brand'

// "children" is whatever a screen puts between the wordmark and the menu, such as the search box.
function Header({ children }) {
  const [isMenuOpen, setIsMenuOpen] = useState(false)
  // useId gives each header its own id, so the Menu button points at the right list.
  const menuId = useId()

  return (
    <header className="flex flex-wrap items-center gap-x-6 gap-y-2 border-b border-stone-900 px-4 py-3 sm:px-6">
      <p className="font-serif text-2xl font-bold tracking-tight sm:text-3xl">Shelfie</p>
      {/* On phones the search box moves to its own line below the menu. */}
      {children && <div className="order-last w-full md:order-none md:w-auto md:flex-1">{children}</div>}
      <nav aria-label="Main" className="relative ml-auto flex items-center gap-2">
        <button
          type="button"
          aria-expanded={isMenuOpen}
          aria-controls={menuId}
          onClick={() => setIsMenuOpen(!isMenuOpen)}
          className={`${navButton} sm:hidden`}
        >
          Menu
        </button>
        {/* A dropdown on phones; from tablet width up these buttons are always in the row. */}
        <div
          id={menuId}
          className={`${
            isMenuOpen ? 'flex' : 'hidden'
          } absolute top-full right-0 z-10 mt-1 w-44 flex-col items-stretch border border-stone-900 bg-paper p-1 sm:static sm:mt-0 sm:flex sm:w-auto sm:flex-row sm:border-0 sm:p-0`}
        >
          <button type="button" className={navButton}>
            Messages
          </button>
          <button type="button" className={navButton}>
            Account
          </button>
        </div>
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
