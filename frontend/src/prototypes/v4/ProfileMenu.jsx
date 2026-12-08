import { useEffect, useId, useRef, useState } from 'react'
import controlStyle from './controlStyle'
import Icon from './Icon'

const menuItem =
  'flex min-h-11 w-full items-center gap-3 rounded-lg px-3 text-left font-semibold focus-visible:outline-3 focus-visible:outline-offset-2 focus-visible:outline-brand'

const otherItems = [
  { label: 'My listings', icon: 'listings' },
  { label: 'Saved', icon: 'bookmark' },
  { label: 'Sign out', icon: 'signOut', hasDivider: true },
]

// The avatar button and the small menu it opens.
function ProfileMenu() {
  const [isOpen, setIsOpen] = useState(false)
  // A ref points at a real element on the page, so we can ask what is inside it or focus it.
  const wrapperRef = useRef(null)
  const buttonRef = useRef(null)
  // useId gives each menu its own id, so the avatar button points at the right one.
  const menuId = useId()

  function closeAndRefocus() {
    setIsOpen(false)
    buttonRef.current.focus()
  }

  // While the menu is open, listen on the whole page for Escape and for presses outside it.
  useEffect(() => {
    if (!isOpen) return

    function handleKeyDown(event) {
      if (event.key !== 'Escape') return
      setIsOpen(false)
      buttonRef.current.focus()
    }

    function handlePointerDown(event) {
      if (!wrapperRef.current.contains(event.target)) setIsOpen(false)
    }

    document.addEventListener('keydown', handleKeyDown)
    document.addEventListener('pointerdown', handlePointerDown)
    return () => {
      document.removeEventListener('keydown', handleKeyDown)
      document.removeEventListener('pointerdown', handlePointerDown)
    }
  }, [isOpen])

  // Tabbing past the last item also closes the menu.
  function handleBlur(event) {
    const next = event.relatedTarget
    if (next && !event.currentTarget.contains(next)) setIsOpen(false)
  }

  return (
    <div ref={wrapperRef} onBlur={handleBlur}>
      {/* On phones the name is hidden, leaving the avatar and the arrow. */}
      <button
        ref={buttonRef}
        type="button"
        aria-label="Account: Mia"
        aria-expanded={isOpen}
        aria-controls={menuId}
        onClick={() => setIsOpen(!isOpen)}
        className={`${controlStyle} flex items-center gap-2 pr-3 pl-1.5`}
      >
        <span aria-hidden="true" className="flex size-8 items-center justify-center rounded-full bg-brand font-semibold text-white">
          M
        </span>
        <span className="hidden font-serif text-lg md:inline md:text-xl">Mia</span>
        <Icon name="chevron" className={`size-4 transition-transform motion-reduce:transition-none ${isOpen ? 'rotate-180' : ''}`} />
      </button>

      {/* Placed against the header, so it opens just below it, on the page's right gutter. */}
      <div
        id={menuId}
        hidden={!isOpen}
        className="absolute top-full right-4 z-20 mt-1 w-60 rounded-xl bg-paper p-2 shadow-[0_8px_30px_rgb(0_0_0/0.16)] sm:right-6 lg:right-8"
      >
        <div className="px-3 pt-1 pb-3">
          <p className="font-serif text-xl">Mia</p>
          <p className="text-sm text-stone-600">Signed in</p>
        </div>
        <ul>
          <li className="mb-1">
            <button type="button" onClick={closeAndRefocus} className={`${menuItem} bg-brand text-white hover:bg-stone-900`}>
              <Icon name="plus" className="size-5" />
              Sell an item
            </button>
          </li>
          {otherItems.map((item) => (
            <li key={item.label} className={item.hasDivider ? 'mt-1 border-t border-stone-200 pt-1' : ''}>
              <button type="button" onClick={closeAndRefocus} className={`${menuItem} hover:bg-stone-200/70`}>
                <Icon name={item.icon} className="size-5" />
                {item.label}
              </button>
            </li>
          ))}
        </ul>
      </div>
    </div>
  )
}

export default ProfileMenu
