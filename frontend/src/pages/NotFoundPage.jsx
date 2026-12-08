import { Link } from 'react-router'
import AppLayout from '../components/AppLayout'
import EmptyState from '../components/EmptyState'
import { primaryLink } from '../components/profile/linkStyles'

export default function NotFoundPage() {
  return (
    <AppLayout>
      <EmptyState
        headingLevel="h1"
        title="Page not found"
        message="The address may be wrong, or the item is no longer here."
        action={<Link to="/browse" className={primaryLink}>Browse listings</Link>}
      />
    </AppLayout>
  )
}
