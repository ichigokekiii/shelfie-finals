// The message under a field. The field points to it with aria-describedby="<name>-error".
function FieldError({ name, message }) {
  if (!message) {
    return null
  }

  return (
    <p id={`${name}-error`} className="mt-2 text-sm text-danger">
      {message}
    </p>
  )
}

export default FieldError
