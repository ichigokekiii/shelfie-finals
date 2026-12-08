function Header({ children }) {
  return (
    <header className="flex flex-wrap items-center justify-between gap-x-10 gap-y-4 border-b border-stone-900 py-5">
      <p className="font-serif text-3xl font-bold tracking-tight">Shelfie</p>
      {children}
    </header>
  )
}

export default Header
