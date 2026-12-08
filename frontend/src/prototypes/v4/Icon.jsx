// Every line icon in V4, drawn on the same 24px grid with the same stroke.
const paths = {
  chat: 'M12 4a8 8 0 0 0-7 12l-1 4 4-1a8 8 0 1 0 4-15Z',
  chevron: 'm6 9 6 6 6-6',
  sliders: 'M4 7h10M18 7h2M4 17h4M12 17h8M16 5v4M10 15v4',
  plus: 'M12 5v14M5 12h14',
  listings: 'M9 6h11M9 12h11M9 18h11M4 6h1M4 12h1M4 18h1',
  bookmark: 'M6 4h12v16l-6-4-6 4Z',
  signOut: 'M10 4H5v16h5M14 8l4 4-4 4M18 12H9',
}

// "className" sets the size, and any extra styling.
function Icon({ name, className }) {
  return (
    <svg
      aria-hidden="true"
      viewBox="0 0 24 24"
      className={`shrink-0 fill-none stroke-current stroke-2 ${className}`}
    >
      <path strokeLinecap="round" strokeLinejoin="round" d={paths[name]} />
    </svg>
  )
}

export default Icon
