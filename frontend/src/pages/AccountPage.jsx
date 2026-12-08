import useAuth from '../auth/useAuth'
import SiteHeader from '../components/SiteHeader'

export default function AccountPage() {
  const { user } = useAuth()

  return (
    <>
      <SiteHeader />
      <main className="mx-auto max-w-5xl px-4 py-10">
        <h1 className="text-3xl font-semibold tracking-tight">Your account</h1>
        <dl className="mt-6 space-y-4">
          <div>
            <dt className="text-sm font-medium text-stone-600">Name</dt>
            <dd className="wrap-anywhere">{user.name}</dd>
          </div>
          <div>
            <dt className="text-sm font-medium text-stone-600">Email</dt>
            <dd className="wrap-anywhere">{user.email}</dd>
          </div>
        </dl>
      </main>
    </>
  )
}
