import { expect, it } from 'vitest'
import { sampleCategories } from './categories'
import { sampleListings, sampleSellers } from './listings'
import { sampleConversations, sampleMessages } from './messages'
import { sampleMyListings, sampleProfile, sampleSavedListings } from './profile'
import { samplePurchaseRequests } from './requests'
import { sampleUpload } from './upload'

// The expected keys are the ones under "Shapes" in handoff/API-CONTRACT.md.
function expectKeys(items, keys) {
  expect(items.length).toBeGreaterThan(0)
  items.forEach((item) => expect(Object.keys(item).sort()).toEqual([...keys].sort()))
}

const publicUserKeys = ['id', 'name', 'location', 'avatar_url']
const listingSummaryKeys = ['id', 'title', 'price_centavos', 'status', 'image_url']
const allRequests = [...samplePurchaseRequests.incoming, ...samplePurchaseRequests.outgoing]

it('matches the contract shapes', () => {
  expectKeys(sampleCategories, ['id', 'name', 'slug'])
  expectKeys(sampleListings, [
    'id', 'title', 'description', 'condition', 'price_centavos', 'status',
    'category', 'images', 'seller', 'is_owner', 'is_saved', 'created_at',
  ])
  expectKeys(sampleSellers, publicUserKeys)
  expectKeys([sampleProfile], ['id', 'name', 'email', 'role', 'location', 'avatar_url'])
  expectKeys([sampleUpload], ['id', 'status', 'image_url', 'candidates'])
  expectKeys(sampleUpload.candidates, ['id', 'label', 'source', 'box'])
  expectKeys(sampleConversations, ['id', 'listing', 'other_user', 'last_message'])
  expectKeys(sampleConversations.map((c) => c.listing), listingSummaryKeys)
  expectKeys(sampleConversations.map((c) => c.other_user), publicUserKeys)
  expectKeys(Object.values(sampleMessages).flat(), ['id', 'body', 'is_mine', 'created_at'])
  expectKeys(allRequests, ['id', 'status', 'listing', 'buyer', 'created_at'])
  expectKeys(allRequests.map((r) => r.listing), listingSummaryKeys)
  expectKeys(allRequests.map((r) => r.buyer), publicUserKeys)
})

it('keeps the samples consistent with each other', () => {
  expect(sampleMyListings.every((l) => l.is_owner && l.seller.id === sampleProfile.id)).toBe(true)
  expect(sampleMyListings.some((l) => l.status === 'sold')).toBe(true)
  expect(sampleSavedListings.every((l) => l.is_saved && l.status === 'available')).toBe(true)

  sampleConversations.forEach((conversation) => {
    const last = sampleMessages[conversation.id].at(-1)
    expect(conversation.last_message).toEqual({ body: last.body, created_at: last.created_at })
  })
})
