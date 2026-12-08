import { Link, useLocation } from 'react-router'

const tabClass = 'border-b-4 px-3 py-3 text-sm font-medium focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand sm:px-5 sm:text-base'
const activeClass = 'border-black font-semibold text-black'
const inactiveClass = 'border-transparent text-stone-600 hover:text-black'

export default function AuthLayout({ activeTab, children }) {
  const { state } = useLocation()
  const isLogin = activeTab === 'login'

  return (
    <main className="mx-auto grid min-h-dvh max-w-7xl content-start gap-8 px-5 py-9 selection:bg-brand selection:text-white sm:px-8 md:grid-cols-[1fr_1.15fr] md:content-center md:items-center md:gap-12 md:px-12 md:py-14 lg:gap-20">
      <div>
        <div aria-hidden="true" className="flex text-4xl leading-[0.82] font-black tracking-[-0.04em] text-black md:flex-col md:text-[clamp(6rem,13vw,12rem)]">
          <span>SHE</span><span>LF</span><span>IE</span>
        </div>
        <p className="mt-4 text-sm text-stone-700 md:mt-7 md:text-base lg:text-lg">
          Same account to list and to browse.
        </p>
      </div>

      <section aria-labelledby="auth-heading">
        <h1 id="auth-heading" className="sr-only">
          {isLogin ? 'Log in to Shelfie' : 'Create your Shelfie account'}
        </h1>

        <nav aria-label="Account access" className="mb-6 flex border-b border-stone-300">
          <Link
            to="/login"
            state={state}
            aria-current={isLogin ? 'page' : undefined}
            className={`${tabClass} ${isLogin ? activeClass : inactiveClass}`}
          >
            Log in
          </Link>
          <Link
            to="/register"
            state={state}
            aria-current={isLogin ? undefined : 'page'}
            className={`${tabClass} ${isLogin ? inactiveClass : activeClass}`}
          >
            Create account
          </Link>
        </nav>

        {children}
      </section>
    </main>
  )
}
