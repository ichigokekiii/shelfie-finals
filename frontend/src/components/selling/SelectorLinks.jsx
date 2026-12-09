import { Link } from 'react-router'
import Button from '../Button'
import { textLink } from '../linkStyles'

// The two ways out of step 1. onChooseAnother lets the sell page reset itself, because a link
// to the page we are already on would not.
function SelectorLinks({ onChooseAnother }) {
  return (
    <div className="mt-3 flex flex-wrap items-center gap-x-6">
      {onChooseAnother ? (
        <Button variant="secondary" onClick={onChooseAnother}>
          Upload a different photo
        </Button>
      ) : (
        <Link to="/sell" className={textLink}>
          Upload a different photo
        </Link>
      )}
      <Link to="/listings/new" className={textLink}>
        Add a single item by hand
      </Link>
    </div>
  )
}

export default SelectorLinks
