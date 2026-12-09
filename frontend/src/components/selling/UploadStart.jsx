import { Link } from 'react-router'
import Button from '../Button'
import { textLink } from '../linkStyles'

// The first thing a seller sees: what the one-photo flow does, and where the photo goes.
function UploadStart({ onUseSample }) {
  return (
    <div className="mx-auto max-w-2xl text-center">
      <h1 className="font-serif text-4xl tracking-tight text-balance sm:text-5xl">Sell an item</h1>
      <p className="mt-4 text-lg text-muted text-pretty">
        Take one photo of the things you want to sell. Shelfie finds each item, so you can list
        them together.
      </p>

      <div className="mt-8 rounded-xl border-2 border-dashed border-stone-400 px-4 py-12">
        <Button disabled aria-describedby="upload-note">
          Choose a photo
        </Button>
        <p id="upload-note" className="mt-3 text-sm text-muted">
          Uploading your own photo is not connected yet. It will take a JPEG or PNG up to 10 MB.
        </p>
        <Button variant="secondary" onClick={onUseSample} className="mt-4">
          Try it with the sample photo
        </Button>
      </div>

      <p className="mt-6">
        <Link to="/listings/new" className={textLink}>
          Add a single item by hand
        </Link>
      </p>
    </div>
  )
}

export default UploadStart
