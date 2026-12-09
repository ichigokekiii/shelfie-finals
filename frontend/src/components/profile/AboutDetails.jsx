// The signed-in person's own details. Other people never see the email.
function AboutDetails({ user }) {
  return (
    <section aria-labelledby="about-heading">
      <h2 id="about-heading" className="sr-only">About you</h2>
      <dl className="space-y-5">
        <div>
          <dt className="text-sm text-muted">Name</dt>
          <dd className="font-serif text-lg wrap-anywhere">{user.name}</dd>
        </div>
        <div>
          <dt className="text-sm text-muted">Email (only you can see this)</dt>
          <dd className="font-serif text-lg wrap-anywhere">{user.email}</dd>
        </div>
        <div>
          <dt className="text-sm text-muted">Location</dt>
          <dd className="font-serif text-lg wrap-anywhere">{user.location || 'Not added yet'}</dd>
        </div>
      </dl>
    </section>
  )
}

export default AboutDetails
