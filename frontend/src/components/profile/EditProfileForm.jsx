import { useEffect, useState } from 'react'
import { Link, useNavigate } from 'react-router'
import { updateProfile } from '../../api/profile'
import useAuth from '../../auth/useAuth'
import readServerErrors from '../../lib/readServerErrors'
import Avatar from '../Avatar'
import Button from '../Button'
import TextField from '../TextField'
import { textLink } from '../linkStyles'

const allowedTypes = ['image/jpeg', 'image/png']
const maxBytes = 10 * 1024 * 1024
const inputStyle =
  'mt-1 block min-h-11 w-full border-b border-stone-500 bg-transparent py-2 font-serif text-lg caret-brand focus-visible:outline-3 focus-visible:outline-offset-2 focus-visible:outline-brand aria-invalid:border-danger'

function EditProfileForm({ user }) {
  const { updateUser } = useAuth()
  const navigate = useNavigate()
  const [name, setName] = useState(user.name)
  const [location, setLocation] = useState(user.location ?? '')
  const [avatar, setAvatar] = useState(null)
  const [previewUrl, setPreviewUrl] = useState('')
  const [errors, setErrors] = useState({})
  const [formError, setFormError] = useState('')
  const [isSaving, setIsSaving] = useState(false)

  // A preview address holds the file in memory until it is released.
  useEffect(() => {
    return () => {
      if (previewUrl) {
        URL.revokeObjectURL(previewUrl)
      }
    }
  }, [previewUrl])

  function handleAvatarChange(event) {
    const file = event.target.files[0]
    setErrors((current) => ({ ...current, avatar: '' }))

    if (!file) {
      setAvatar(null)
      setPreviewUrl('')
      return
    }

    if (!allowedTypes.includes(file.type) || file.size > maxBytes) {
      setAvatar(null)
      setPreviewUrl('')
      setErrors((current) => ({ ...current, avatar: 'Choose a JPEG or PNG up to 10 MB.' }))
      event.target.value = ''
      return
    }

    setAvatar(file)
    setPreviewUrl(URL.createObjectURL(file))
  }

  async function handleSubmit(event) {
    event.preventDefault()
    setErrors({})
    setFormError('')
    setIsSaving(true)

    try {
      const savedUser = await updateProfile({ name, location, avatar })
      // Tell the rest of the app about the new name and photo.
      updateUser?.(savedUser)
      navigate('/me/about')
    } catch (error) {
      const result = readServerErrors(error)
      setErrors(result.fieldErrors)
      setFormError(result.formError)
      setIsSaving(false)
    }
  }

  return (
    <form onSubmit={handleSubmit} className="mt-8 space-y-6">
      <TextField label="Name" name="name" type="text" value={name} onChange={(event) => setName(event.target.value)} autoComplete="name" error={errors.name} />

      {/* Not a TextField, because TextField is always required and location is optional. */}
      <div>
        <label htmlFor="location" className="block text-sm text-muted">Location (optional)</label>
        <input
          id="location"
          name="location"
          type="text"
          value={location}
          onChange={(event) => setLocation(event.target.value)}
          autoComplete="address-level2"
          aria-invalid={errors.location ? true : undefined}
          aria-describedby={errors.location ? 'location-error' : undefined}
          className={inputStyle}
        />
        {errors.location && <p id="location-error" className="mt-2 text-sm text-danger">{errors.location}</p>}
      </div>

      <div>
        <div className="mb-3 flex items-center gap-4">
          {previewUrl ? (
            <img src={previewUrl} alt="Preview of your new profile photo" className="size-20 shrink-0 rounded-full bg-line object-cover" />
          ) : (
            <Avatar person={user} className="size-20 text-3xl" />
          )}
        </div>
        <label htmlFor="avatar" className="block text-sm text-muted">Profile photo (JPEG or PNG, up to 10 MB)</label>
        <input
          id="avatar"
          name="avatar"
          type="file"
          accept="image/jpeg,image/png"
          onChange={handleAvatarChange}
          aria-invalid={errors.avatar ? true : undefined}
          aria-describedby={errors.avatar ? 'avatar-error' : undefined}
          className="mt-1 block min-h-11 w-full text-muted"
        />
        {errors.avatar && <p id="avatar-error" className="mt-2 text-sm text-danger">{errors.avatar}</p>}
      </div>

      {formError && <p role="alert" className="text-danger">{formError}</p>}

      <div className="flex flex-wrap items-center gap-6">
        <Button type="submit" disabled={isSaving}>{isSaving ? 'Saving...' : 'Save changes'}</Button>
        <Link to="/me/about" className={textLink}>Cancel</Link>
      </div>
    </form>
  )
}

export default EditProfileForm
