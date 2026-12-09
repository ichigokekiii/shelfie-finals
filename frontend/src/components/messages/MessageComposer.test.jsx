import { fireEvent, render, screen, waitFor } from '@testing-library/react'
import { expect, it, vi } from 'vitest'
import MessageComposer from './MessageComposer'

function type(text) {
  fireEvent.change(screen.getByLabelText('Message'), { target: { value: text } })
}

it('sends the typed text and clears the box', async () => {
  const onSend = vi.fn().mockResolvedValue()
  render(<MessageComposer onSend={onSend} />)

  type('Is it still here?')
  fireEvent.click(screen.getByRole('button', { name: 'Send' }))

  await waitFor(() => expect(onSend).toHaveBeenCalledWith('Is it still here?'))
  await waitFor(() => expect(screen.getByLabelText('Message')).toHaveValue(''))
})

it('blocks an empty message before any request', () => {
  const onSend = vi.fn()
  render(<MessageComposer onSend={onSend} />)

  type('   ')
  fireEvent.click(screen.getByRole('button', { name: 'Send' }))

  expect(screen.getByRole('alert')).toHaveTextContent('Write a message first')
  expect(onSend).not.toHaveBeenCalled()
})

it('blocks a message of 2001 characters but allows 2000', async () => {
  const onSend = vi.fn().mockResolvedValue()
  render(<MessageComposer onSend={onSend} />)

  type('a'.repeat(2001))
  fireEvent.click(screen.getByRole('button', { name: 'Send' }))
  expect(screen.getByRole('alert')).toHaveTextContent('2000 characters')
  expect(onSend).not.toHaveBeenCalled()

  type('a'.repeat(2000))
  fireEvent.click(screen.getByRole('button', { name: 'Send' }))
  await waitFor(() => expect(onSend).toHaveBeenCalledTimes(1))
})

it('keeps the text and shows the server message when sending fails', async () => {
  const error = { response: { status: 422, data: { errors: { body: ['The body is too long.'] } } } }
  render(<MessageComposer onSend={vi.fn().mockRejectedValue(error)} />)

  type('Hello')
  fireEvent.click(screen.getByRole('button', { name: 'Send' }))

  expect(await screen.findByRole('alert')).toHaveTextContent('The body is too long.')
  expect(screen.getByLabelText('Message')).toHaveValue('Hello')
})

it('shows a general message for other failures', async () => {
  render(<MessageComposer onSend={vi.fn().mockRejectedValue(new Error('down'))} />)

  type('Hello')
  fireEvent.click(screen.getByRole('button', { name: 'Send' }))

  expect(await screen.findByRole('alert')).toHaveTextContent('Could not send')
})

it('counts the length of the trimmed text, as sent', async () => {
  const onSend = vi.fn().mockResolvedValue()
  render(<MessageComposer onSend={onSend} />)

  type(`  ${'a'.repeat(2000)}  `)
  fireEvent.click(screen.getByRole('button', { name: 'Send' }))

  await waitFor(() => expect(onSend).toHaveBeenCalledWith('a'.repeat(2000)))
})
