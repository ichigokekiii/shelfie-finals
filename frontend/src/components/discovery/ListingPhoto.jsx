import { useState } from 'react'

// The big photo on the listing page, with a plain panel when there is no photo to show.
function ListingPhoto({ url, title }) {
  const [hasFailed, setHasFailed] = useState(false)

  if (!url || hasFailed) {
    return (
      <div className="flex aspect-square items-center justify-center rounded-xl bg-line p-6 text-center text-muted">
        No photo available for {title}
      </div>
    )
  }

  return (
    <img
      src={url}
      alt={title}
      onError={() => setHasFailed(true)}
      className="max-h-[80vh] w-full rounded-xl bg-line object-contain"
    />
  )
}

export default ListingPhoto
