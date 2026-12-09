const maxMessageLength = 2000

// Checked before any request. Returns an error text, or '' when the message can be sent.
export function checkMessage(body) {
  // The trimmed text is what gets sent, so it is what gets counted.
  const text = body.trim()
  if (text === '') return 'Write a message first.'
  if (text.length > maxMessageLength) return `Messages can be up to ${maxMessageLength} characters.`
  return ''
}
