import { useLocation, useNavigate } from 'react-router'
import useAuth from '../../auth/useAuth'
import { textLink } from '../linkStyles'
import useSaveState from './SaveButtonState'

// The text "Save" button on the listing page. Guests are sent to the login page.
function SaveButton({ listingId, title, initialSaved }) {
  const { user } = useAuth()
  const navigate = useNavigate()
  const location = useLocation()
  const { isSaved, hasError, toggle } = useSaveState(listingId, initialSaved)

  function handleClick() {
    if (!user) {
      // "state" tells the login page where to send you back to.
      navigate('/login', { state: { from: location } })
      return
    }
    toggle()
  }

  return (
    <div>
      <button type="button" aria-label={isSaved ? `Remove ${title} from saved` : `Save ${title}`} aria-pressed={isSaved} onClick={handleClick} className={`${textLink} cursor-pointer font-semibold`}>
        {isSaved ? 'Saved' : 'Save'}
      </button>
      {hasError && <p role="alert" className="text-sm text-danger">Could not save this listing. Try again.</p>}
    </div>
  )
}

export default SaveButton
