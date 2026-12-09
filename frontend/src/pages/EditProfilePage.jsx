import useAuth from '../auth/useAuth'
import AppLayout from '../components/AppLayout'
import EditProfileForm from '../components/profile/EditProfileForm'

export default function EditProfilePage() {
  const { user } = useAuth()

  return (
    <AppLayout>
      <div className="mx-auto max-w-md">
        <h1 className="font-serif text-4xl tracking-tight">Edit profile</h1>
        <EditProfileForm user={user} />
      </div>
    </AppLayout>
  )
}
