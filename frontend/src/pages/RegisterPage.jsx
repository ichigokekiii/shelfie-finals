import { useState } from 'react'
import { Navigate, useLocation } from 'react-router'
import useAuth from '../auth/useAuth'
import AuthLayout from '../components/AuthLayout'
import TextField from '../components/TextField'
import readServerErrors from '../lib/readServerErrors'

export default function RegisterPage() {
  const { user, isLoading, register } = useAuth()
  // "state.from" is the protected page that sent the visitor here, if any.
  const { state } = useLocation()
  const [fields, setFields] = useState({
    name: '',
    email: '',
    password: '',
    password_confirmation: '',
  })
  const [fieldErrors, setFieldErrors] = useState({})
  const [formError, setFormError] = useState('')
  const [submission, setSubmission] = useState('idle')
  const isSubmitting = submission === 'pending'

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
      await register(fields)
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
    <AuthLayout activeTab="register">
      {isLoading ? (
        <p role="status" className="text-stone-600">Loading…</p>
      ) : (
        <form onSubmit={handleSubmit}>
          <fieldset disabled={isSubmitting} className="min-w-0 space-y-5">
            <TextField
              label="Name"
              name="name"
              type="text"
              autoComplete="name"
              value={fields.name}
              onChange={handleChange}
              error={fieldErrors.name}
            />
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
              autoComplete="new-password"
              value={fields.password}
              onChange={handleChange}
              error={fieldErrors.password}
            />
            <TextField
              label="Confirm password"
              name="password_confirmation"
              type="password"
              autoComplete="new-password"
              value={fields.password_confirmation}
              onChange={handleChange}
              error={fieldErrors.password_confirmation}
            />
            {formError && <p role="alert" className="text-sm text-red-800">{formError}</p>}
            <button
              type="submit"
              disabled={isSubmitting}
              className="w-full cursor-pointer rounded-md bg-brand px-4 py-3 font-semibold text-white hover:bg-brand/90 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand disabled:cursor-wait disabled:bg-brand/80"
            >
              {isSubmitting ? 'Creating account…' : 'Create account'}
            </button>
          </fieldset>
        </form>
      )}
    </AuthLayout>
  )
}
