import { Link } from 'react-router'
import Button from '../Button'
import { textLink } from '../linkStyles'

// The ways out when a photo is still being worked on or did not work.
// onDrawByHand and onChooseAnother are optional. Each one adds a button when it is given.
function UploadLinks({ onDrawByHand, onChooseAnother }) {
  return (
    <div className="flex flex-wrap items-center justify-center gap-x-6">
      {onDrawByHand && (
        <Button variant="secondary" onClick={onDrawByHand}>
          Draw boxes by hand
        </Button>
      )}
      {onChooseAnother && (
        <Button variant="secondary" onClick={onChooseAnother}>
          Upload a different photo
        </Button>
      )}
      {!onChooseAnother && (
        <Link to="/sell" className={textLink}>
          Start again
        </Link>
      )}
      <Link to="/listings/new" className={textLink}>
        Add a single item by hand
      </Link>
    </div>
  )
}

export default UploadLinks
