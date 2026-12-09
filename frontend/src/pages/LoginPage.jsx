import { useEffect, useState } from 'react'
import { Navigate, useLocation, useNavigate } from 'react-router'
import useAuth from '../auth/useAuth'
import AuthLayout from '../components/AuthLayout'
import TextField from '../components/TextField'
import readServerErrors from '../lib/readServerErrors'

export default function LoginPage() {
  const { user, isLoading, login } = useAuth()
  const { state } = useLocation()
  const navigate = useNavigate()
  // Read the message once, so it can be removed from the router state below.
  const [sessionExpired] = useState(Boolean(state?.sessionExpired))
  const [fields, setFields] = useState({ email: '', password: '' })
  const [fieldErrors, setFieldErrors] = useState({})
  const [formError, setFormError] = useState('')
  const [submission, setSubmission] = useState('idle')
  const isSubmitting = submission === 'pending'

  // Router state survives a reload, so drop the flag (keeping "from") to stop the message coming back.
  useEffect(() => {
    if (state?.sessionExpired) {
      navigate('/login', { replace: true, state: { from: state.from } })
    }
  }, [state, navigate])

  function handleChange(event) {
    const { name, value } = event.target
    setFields((previousFields) => ({ ...previousFields, [name]: value }))
    setFieldErrors((previousErrors) => ({ ...previousErrors, [name]: undefined }))
  }

  async function handleSubmit(event) {
    event.preventDefault()
    if (isSubmitting) {
      return
    }

    setFieldErrors({})
    setFormError('')
    setSubmission('pending')

    try {
      await login(fields)
      setSubmission('succeeded')
    } catch (error) {
      const errors = readServerErrors(error)
      setFieldErrors(errors.fieldErrors)
      setFormError(errors.formError)
      setSubmission('idle')
    }
  }

  if (submission === 'succeeded') {
    return <Navigate to={state?.from ?? '/'} replace />
  }

  if (user && !isSubmitting) {
    return <Navigate to="/" replace />
  }

  return (
    <AuthLayout activeTab="login">
      {isLoading ? (
        <p role="status" className="text-stone-600">Loading…</p>
      ) : (
        <form onSubmit={handleSubmit}>
          <fieldset disabled={isSubmitting} className="min-w-0 space-y-5">
            <TextField
              label="Email"
              name="email"
              type="email"
              autoComplete="email"
              value={fields.email}
              onChange={handleChange}
              error={fieldErrors.email}
            />
            <TextField
              label="Password"
              name="password"
              type="password"
              autoComplete="current-password"
              value={fields.password}
              onChange={handleChange}
              error={fieldErrors.password}
            />
            {!formError && sessionExpired && (
              <p role="alert" className="text-sm text-red-800">Your session expired. Please sign in again.</p>
            )}
            {formError && <p role="alert" className="text-sm text-red-800">{formError}</p>}
            <button
              type="submit"
              disabled={isSubmitting}
              className="w-full cursor-pointer rounded-md bg-brand px-4 py-3 font-semibold text-white hover:bg-brand/90 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand disabled:cursor-wait disabled:bg-brand/80"
            >
              {isSubmitting ? 'Logging in…' : 'Log in'}
            </button>
          </fieldset>
        </form>
      )}
    </AuthLayout>
  )
}
