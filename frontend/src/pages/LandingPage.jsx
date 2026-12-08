import { Link } from 'react-router'
import AppLayout from '../components/AppLayout'
import HowItWorks from '../components/discovery/HowItWorks'
import ListingGrid from '../components/discovery/ListingGrid'
import { primaryLink, textLink } from '../components/discovery/styles'
import { sampleListings } from '../sample/listings'

const previewListings = sampleListings.filter((listing) => listing.status === 'available').slice(0, 10)

export default function LandingPage() {
  return (
    <AppLayout>
      <div className="text-center">
        <h1 className="font-serif text-[min(23vw,18rem)] leading-none font-bold tracking-tighter">Shelfie</h1>
        <p className="mt-4 text-xl text-balance sm:text-2xl">Upload one photo. List what you no longer need.</p>
        <div className="mt-8 flex flex-wrap items-center justify-center gap-x-8 gap-y-3">
          <Link to="/sell" className={primaryLink}>Start listing</Link>
          <Link to="/browse" className={textLink}>Browse the feed</Link>
        </div>
      </div>

      <section aria-labelledby="preview" className="mt-12 sm:mt-16">
        <h2 id="preview" className="mb-6 font-serif text-3xl tracking-tight sm:text-4xl">Finds, not classifieds.</h2>
        <ListingGrid listings={previewListings} columns="md:columns-3 lg:columns-5" />
      </section>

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
          <Link to="/messages" className={textLink}>Messages</Link>
        </nav>
      </footer>
    </AppLayout>
  )
}
