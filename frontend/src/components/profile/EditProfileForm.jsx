import { useState } from 'react'
import { Link } from 'react-router'
import Button from '../Button'
import TextField from '../TextField'
import { textLink } from '../linkStyles'

function EditProfileForm({ user }) {
  const [name, setName] = useState(user.name)
  const [location, setLocation] = useState(user.location ?? '')

  // Saving comes later. This stops the browser from reloading the page.
  function handleSubmit(event) {
    event.preventDefault()
  }

  return (
    <form onSubmit={handleSubmit} className="mt-8 space-y-6">
      <TextField label="Name" name="name" type="text" value={name} onChange={(event) => setName(event.target.value)} autoComplete="name" />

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
          className="mt-1 block min-h-11 w-full border-b border-stone-500 bg-transparent py-2 font-serif text-lg caret-brand focus-visible:outline-3 focus-visible:outline-offset-2 focus-visible:outline-brand"
        />
      </div>

      <div>
        <label htmlFor="avatar" className="block text-sm text-muted">Profile photo</label>
        <input id="avatar" name="avatar" type="file" accept="image/jpeg,image/png" disabled aria-describedby="avatar-note" className="mt-1 block min-h-11 w-full text-muted disabled:cursor-not-allowed" />
        <p id="avatar-note" className="text-sm text-muted">Photo upload is not available yet.</p>
      </div>

      <div>
        <div className="flex flex-wrap items-center gap-6">
          <Button type="submit" disabled aria-describedby="save-note">Save changes</Button>
          <Link to="/me/about" className={textLink}>Cancel</Link>
        </div>
        <p id="save-note" className="mt-3 text-sm text-muted">Saving is not available yet, so changes here are not kept.</p>
      </div>
    </form>
  )
}

export default EditProfileForm
