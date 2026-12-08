import HealthStatus from './HealthStatus'

function HealthPage() {
  return (
    <main className="flex min-h-screen items-center justify-center p-4">
      <section className="w-full max-w-sm rounded-2xl border border-stone-200 bg-white p-6 text-center">
        <h1 className="text-3xl font-semibold tracking-tight">Shelfie</h1>
        <p className="mt-1 mb-6 text-stone-600">System check</p>
        <HealthStatus />
      </section>
    </main>
  )
}

export default HealthPage
