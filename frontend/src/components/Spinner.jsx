function Spinner({ label = 'Loading' }) {
  return (
    <div role="status" className="flex items-center justify-center gap-3 py-8 text-muted">
      <span aria-hidden="true" className="size-6 animate-spin rounded-full border-3 border-line border-t-brand motion-reduce:animate-none" />
      {label}
    </div>
  )
}

export default Spinner
