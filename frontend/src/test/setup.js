import '@testing-library/jest-dom/vitest'
import { cleanup } from '@testing-library/react'
import { afterEach } from 'vitest'

// Remove the rendered component after each test, so tests do not see each other.
afterEach(cleanup)
