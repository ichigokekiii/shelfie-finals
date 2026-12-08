import pageWidth from './pageWidth'
import ProfileMenu from './ProfileMenu'

// "children" is whatever a screen puts between the wordmark and the buttons, such as the search box.
function Header({ children }) {
  return (
    <header className="border-b border-stone-200">
      <div className={`${pageWidth} flex flex-wrap items-center gap-x-6 gap-y-2 py-3`}>
        <p className="font-serif text-3xl font-bold tracking-tight text-brand">Shelfie</p>

        {/* On phones this drops to its own full-width row. */}
        {children && <div className="order-last w-full sm:order-none sm:w-auto sm:flex-1">{children}</div>}

        <div className="ml-auto flex items-center gap-1">
          <button
            type="button"
            aria-label="Messages"
            className="flex size-11 items-center justify-center rounded-full hover:bg-stone-200/70 focus-visible:outline-2 focus-visible:outline-brand"
          >
            <svg aria-hidden="true" viewBox="0 0 24 24" className="size-6 fill-none stroke-current stroke-2">
              <path strokeLinejoin="round" d="M12 4a8 8 0 0 0-7 12l-1 4 4-1a8 8 0 1 0 4-15Z" />
            </svg>
          </button>
          <ProfileMenu />
        </div>
      </div>
    </header>
  )
}

export default Header
