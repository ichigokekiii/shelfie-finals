import { readFileSync } from 'node:fs'
import { dirname, resolve } from 'node:path'
import { fileURLToPath } from 'node:url'
import { describe, expect, it } from 'vitest'
import { sampleUpload } from './upload.js'

// The backend's fake detector returns these boxes. They must match the sample photo candidates.
const here = dirname(fileURLToPath(import.meta.url))
const cannedPath = resolve(here, '../../../backend/resources/demo/canned-items.json')

describe('canned detector items', () => {
  it('match the sample upload candidates', () => {
    const canned = JSON.parse(readFileSync(cannedPath, 'utf8'))
    const fromSample = sampleUpload.candidates.map(({ label, box }) => ({ label, box }))

    expect(canned).toEqual(fromSample)
  })
})
