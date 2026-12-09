import { useEffect, useState } from 'react'
import { Link } from 'react-router'
import { getListings } from '../api/listings'
import AppLayout from '../components/AppLayout'
import HowItWorks from '../components/discovery/HowItWorks'
import ListingGrid from '../components/discovery/ListingGrid'
import { primaryLink, textLink } from '../components/linkStyles'
export default function LandingPage() {
  // The newest listings for the preview. If they cannot load, the section is simply left out.
  const [previewListings, setPreviewListings] = useState([])

  useEffect(() => {
    let isStale = false
    getListings({}, 1)
      .then((response) => {
        // The landing page is for guests, so any saved or owner marks are cleared.
        const guestView = response.data.slice(0, 10).map((listing) => ({ ...listing, is_saved: false, is_owner: false }))
        if (!isStale) setPreviewListings(guestView)
      })
      .catch(() => {})
    return () => {
      isStale = true
    }
  }, [])

  return (
    <AppLayout>
      <section aria-labelledby="hero" className="text-center">
        <h1 id="hero" className="font-serif text-[min(23vw,18rem)] leading-none font-bold tracking-tighter">Shelfie</h1>
        <p className="mt-4 text-xl text-balance sm:text-2xl">Upload one photo. List what you no longer need.</p>
        <div className="mt-8 flex flex-wrap items-center justify-center gap-x-8 gap-y-3">
          <Link to="/sell" className={primaryLink}>Start selling</Link>
          <Link to="/browse" className={textLink}>Browse the feed</Link>
        </div>
      </section>

      {previewListings.length > 0 && (
        <section aria-labelledby="preview" className="mt-12 sm:mt-16">
          <h2 id="preview" className="mb-6 font-serif text-3xl tracking-tight sm:text-4xl">Finds, not classifieds.</h2>
          <ListingGrid listings={previewListings} columns="md:columns-3 lg:columns-5" />
        </section>
      )}

      <HowItWorks />

      <section aria-labelledby="closing" className="border-t border-line py-20 text-center sm:py-32">
        <h2 id="closing" className="font-serif text-5xl tracking-tight text-balance sm:text-7xl">Keep it in use.</h2>
        <p className="mt-5 text-lg text-balance">List what you no longer need. Someone nearby might.</p>
        <div className="mt-8 flex flex-wrap items-center justify-center gap-x-8 gap-y-3">
          <Link to="/sell" className={primaryLink}>Create a listing</Link>
          <Link to="/browse" className={textLink}>Open the feed</Link>
        </div>
      </section>

      <footer className="flex flex-wrap items-center gap-x-8 gap-y-2 border-t border-line pt-6">
        <p className="font-serif text-xl font-bold">Shelfie</p>
        <nav aria-label="Footer" className="flex gap-6">
          <Link to="/browse" className={textLink}>Feed</Link>
          <a href="#how-it-works" className={textLink}>How it works</a>
          <Link to="/messages" className={textLink}>Messages</Link>
        </nav>
      </footer>
    </AppLayout>
  )
}
