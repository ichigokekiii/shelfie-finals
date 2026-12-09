import { Link } from 'react-router'
import linkStyle from './linkStyle'

// The two ways out when a photo is still being worked on or did not work.
function UploadLinks() {
  return (
    <div className="flex flex-wrap justify-center gap-x-6">
      <Link to="/sell" className={linkStyle}>
        Start again
      </Link>
      <Link to="/listings/new" className={linkStyle}>
        Add a single item by hand
      </Link>
    </div>
  )
}

export default UploadLinks
