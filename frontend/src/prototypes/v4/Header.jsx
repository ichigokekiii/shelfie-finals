import { useId } from 'react'
import controlStyle from './controlStyle'
import Icon from './Icon'
import pageWidth from '../../components/pageWidth'
import ProfileMenu from './ProfileMenu'

// "children" is whatever a screen puts between the wordmark and the buttons, such as the search box.
// "hasRule" draws a line under the header, for screens with no category row to draw it.
function Header({ children, hasRule }) {
  // useId gives each header its own id for the "unread messages" note.
  const unreadId = useId()

  return (
    <header className={hasRule ? 'border-b border-stone-200' : ''}>
      {/* "relative" lets the profile menu position itself against this whole row. */}
      <div className={`${pageWidth} relative flex flex-wrap items-center gap-x-6 gap-y-2 py-3`}>
        <p className="font-serif text-2xl font-bold tracking-tight sm:text-3xl">Shelfie</p>

        {/* On phones the search box moves to its own line below the buttons. */}
        {children && <div className="order-last w-full md:order-none md:w-auto md:flex-1">{children}</div>}

        {/* The negative margin lines the account arrow up with the page's right edge. */}
        <nav aria-label="Main" className="-mr-3 ml-auto flex items-center gap-2">
          <button
            type="button"
            aria-label="Messages"
            aria-describedby={unreadId}
            className={`${controlStyle} relative flex w-11 items-center justify-center`}
          >
            <Icon name="chat" className="size-6" />
            <span aria-hidden="true" className="absolute top-2 right-2 size-2.5 rounded-full bg-brand ring-2 ring-paper" />
            <span id={unreadId} className="sr-only">
              You have unread messages
            </span>
          </button>
          <ProfileMenu />
        </nav>
      </div>
    </header>
  )
}

export default Header
