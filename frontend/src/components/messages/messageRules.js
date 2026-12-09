const maxMessageLength = 2000

// Checked before any request. Returns an error text, or '' when the message can be sent.
export function checkMessage(body) {
  if (body.trim() === '') return 'Write a message first.'
  if (body.length > maxMessageLength) return `Messages can be up to ${maxMessageLength} characters.`
  return ''
}
