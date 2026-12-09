// A round picture of a person. Without a photo it shows the first letter of the name.
// The name is always written next to it, so screen readers can skip the picture.
function Avatar({ person, className = 'size-11 text-lg' }) {
  if (person.avatar_url) {
    return <img src={person.avatar_url} alt="" className={`shrink-0 rounded-full bg-line object-cover ${className}`} />
  }

  return (
    <span aria-hidden="true" className={`flex shrink-0 items-center justify-center rounded-full bg-brand font-semibold text-white ${className}`}>
      {person.name.charAt(0).toUpperCase()}
    </span>
  )
}

export default Avatar
