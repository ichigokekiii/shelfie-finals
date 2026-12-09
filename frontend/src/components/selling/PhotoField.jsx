import { useEffect, useState } from 'react'
import FieldError from './FieldError'

const allowedTypes = ['image/jpeg', 'image/png']
const maxBytes = 10 * 1024 * 1024

// Picks one photo and previews it. "currentUrl" is the photo the listing already has.
// "onChange" gets the chosen file, or null. "error" is a message from the parent, such as
// the server's.
function PhotoField({ currentUrl, onChange, error: parentError }) {
  const [pickedUrl, setPickedUrl] = useState('')
  const [pickError, setPickError] = useState('')
  const [hasFailed, setHasFailed] = useState(false)
  const shownUrl = pickedUrl || currentUrl
  const error = pickError || parentError

  // A preview address holds the file in memory until it is released.
  useEffect(() => {
    return () => {
      if (pickedUrl) {
        URL.revokeObjectURL(pickedUrl)
      }
    }
  }, [pickedUrl])

  function handleChange(event) {
    const file = event.target.files[0]
    setPickError('')
    setHasFailed(false)

    if (!file) {
      setPickedUrl('')
      onChange?.(null)
      return
    }

    if (!allowedTypes.includes(file.type) || file.size > maxBytes) {
      setPickedUrl('')
      setPickError('Choose a JPEG or PNG up to 10 MB.')
      event.target.value = ''
      onChange?.(null)
      return
    }

    setPickedUrl(URL.createObjectURL(file))
    onChange?.(file)
  }

  return (
    <div>
      {shownUrl && !hasFailed ? (
        <img
          src={shownUrl}
          alt="Photo of the item"
          onError={() => setHasFailed(true)}
          className="mb-4 block max-h-[55svh] w-full rounded-xl bg-line object-contain"
        />
      ) : (
        <p className="mb-4 flex aspect-square items-center justify-center rounded-xl bg-line text-muted">
          {hasFailed ? 'The photo could not be shown.' : 'No photo yet'}
        </p>
      )}
      <label htmlFor="photo" className="block text-sm text-muted">
        {currentUrl ? 'Replace the photo (JPEG or PNG, up to 10 MB)' : 'Photo (JPEG or PNG, up to 10 MB)'}
      </label>
      <input
        id="photo"
        name="photo"
        type="file"
        accept="image/jpeg,image/png"
        onChange={handleChange}
        aria-invalid={error ? true : undefined}
        aria-describedby={error ? 'photo-error' : undefined}
        className="mt-2 block min-h-11 w-full text-sm file:mr-4 file:min-h-11 file:cursor-pointer file:rounded-full file:border-0 file:bg-line file:px-4 file:font-semibold focus-visible:outline-3 focus-visible:outline-offset-2 focus-visible:outline-brand"
      />
      <FieldError name="photo" message={error} />
    </div>
  )
}

export default PhotoField
