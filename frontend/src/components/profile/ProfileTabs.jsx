import { Link } from 'react-router'

const tabs = [
  { label: 'Listings', to: '/me/listings' },
  { label: 'Saved', to: '/me/saved' },
  { label: 'Requests', to: '/me/requests' },
  { label: 'About', to: '/me/about' },
]

// Each tab is a link with its own address, so Back and refresh keep the same tab.
function ProfileTabs({ current }) {
  return (
    <nav aria-label="Profile" className="mt-8 flex border-b border-line">
      {tabs.map((tab) => (
        <Link
          key={tab.to}
          to={tab.to}
          aria-current={tab.to === current ? 'page' : undefined}
          className="flex min-h-11 flex-1 items-center justify-center border-b-4 border-transparent px-2 text-muted hover:text-ink focus-visible:outline-3 focus-visible:-outline-offset-3 focus-visible:outline-brand aria-[current=page]:border-ink aria-[current=page]:font-semibold aria-[current=page]:text-ink sm:flex-none sm:px-6"
        >
          {tab.label}
        </Link>
      ))}
    </nav>
  )
}

export default ProfileTabs
