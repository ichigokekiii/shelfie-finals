import useAuth from '../auth/useAuth'
import SiteHeader from '../components/SiteHeader'

export default function HomePage() {
  const { user, isLoading } = useAuth()

  return (
    <>
      <SiteHeader />
      <main className="mx-auto max-w-5xl px-4 py-10">
        <h1 className="text-3xl font-semibold tracking-tight">Welcome to Shelfie</h1>
        <p className="mt-3 text-stone-700">Listings will show here.</p>
        {!user && !isLoading && (
          <p className="mt-1 text-stone-700">Create an account to save, message and sell.</p>
        )}
      </main>
    </>
  )
}
