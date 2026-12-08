import { Link } from 'react-router'
import AppLayout from '../components/AppLayout'
import EmptyState from '../components/EmptyState'

// A placeholder for menu pages that are not built yet.
export default function ComingSoonPage({ title }) {
  return (
    <AppLayout>
      <EmptyState
        headingLevel="h1"
        title={`${title} is coming soon`}
        message="This page is not ready yet."
        action={
          <Link to="/" className="inline-flex min-h-11 items-center underline underline-offset-8 hover:text-brand focus-visible:outline-3 focus-visible:outline-offset-4 focus-visible:outline-brand">
            Back to home
          </Link>
        }
      />
    </AppLayout>
  )
}
