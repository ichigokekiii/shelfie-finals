const base =
  'min-h-11 min-w-11 cursor-pointer focus-visible:outline-3 focus-visible:outline-offset-4 focus-visible:outline-brand disabled:cursor-not-allowed'

const variants = {
  primary: 'rounded-full bg-brand px-8 py-2 font-semibold text-white hover:bg-ink disabled:bg-line disabled:text-muted',
  secondary: 'underline underline-offset-8 hover:text-brand disabled:text-muted',
  ghost: 'rounded-full px-4 py-2 font-semibold hover:bg-line/70 disabled:text-muted',
}

// "...rest" collects every other prop, such as onClick, and passes it to the real button.
function Button({ variant = 'primary', type = 'button', disabled, children, className = '', ...rest }) {
  return (
    <button type={type} disabled={disabled} className={`${base} ${variants[variant]} ${className}`} {...rest}>
      {children}
    </button>
  )
}

export default Button
