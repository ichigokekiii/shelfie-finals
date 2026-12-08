import useAuth from '../auth/useAuth'
import AppLayout from '../components/AppLayout'

export default function HomePage() {
  const { user, isLoading } = useAuth()

  return (
    <AppLayout>
      <h1 className="text-3xl font-semibold tracking-tight">Welcome to Shelfie</h1>
      <p className="mt-3 text-stone-700">Listings will show here.</p>
      {!user && !isLoading && (
        <p className="mt-1 text-stone-700">Create an account to save, message and sell.</p>
      )}
    </AppLayout>
  )
}
