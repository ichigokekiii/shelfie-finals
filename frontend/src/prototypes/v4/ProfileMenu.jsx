import { useEffect, useId, useRef, useState } from 'react'

const menuItem =
  'min-h-11 w-full rounded-lg px-3 text-left font-semibold focus-visible:outline-3 focus-visible:outline-offset-2 focus-visible:outline-brand'

const otherItems = ['My listings', 'Saved', 'Sign out']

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
    <div ref={wrapperRef} onBlur={handleBlur} className="relative">
      {/* The negative margin lines the avatar (or name) up with the page's right edge. */}
      <button
        ref={buttonRef}
        type="button"
        aria-label="Account: Mia"
        aria-expanded={isOpen}
        aria-controls={menuId}
        onClick={() => setIsOpen(!isOpen)}
        className="-mr-1 flex size-11 items-center justify-center rounded-full hover:bg-stone-200/70 focus-visible:outline-2 focus-visible:outline-brand md:-mr-3 md:w-auto md:gap-2 md:px-1 md:pr-3"
      >
        <span aria-hidden="true" className="flex size-9 items-center justify-center rounded-full bg-brand font-semibold text-white">
          M
        </span>
        <span className="hidden text-sm font-medium md:inline">Mia</span>
      </button>

      <ul
        id={menuId}
        hidden={!isOpen}
        className="absolute top-full right-0 z-20 mt-2 w-52 rounded-xl border border-stone-300 bg-paper p-2 shadow-lg"
      >
        <li className="mb-1">
          <button type="button" onClick={closeAndRefocus} className={`${menuItem} bg-brand text-white hover:bg-stone-900`}>
            Sell an item
          </button>
        </li>
        {otherItems.map((item) => (
          <li key={item}>
            <button type="button" onClick={closeAndRefocus} className={`${menuItem} hover:bg-stone-200/70`}>
              {item}
            </button>
          </li>
        ))}
      </ul>
    </div>
  )
}

export default ProfileMenu
