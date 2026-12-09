// Dates arrive as ISO strings. These show them in Manila time.
function formatter(options) {
  return new Intl.DateTimeFormat('en-PH', { timeZone: 'Asia/Manila', ...options })
}

export function formatDay(isoDate) {
  return formatter({ month: 'long', day: 'numeric', year: 'numeric' }).format(new Date(isoDate))
}

export function formatShortDay(isoDate) {
  return formatter({ month: 'short', day: 'numeric' }).format(new Date(isoDate))
}

export function formatTime(isoDate) {
  return formatter({ hour: 'numeric', minute: '2-digit' }).format(new Date(isoDate))
}
