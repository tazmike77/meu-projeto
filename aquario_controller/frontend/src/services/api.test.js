import { describe, it, expect } from 'vitest'
import { __test__ } from './api'

describe('API helpers', () => {
  it('sanitizes potentially dangerous strings', () => {
    expect(__test__.sanitizeInput('<script>alert(1)</script>')).toBe('scriptalert(1)/script')
    expect(__test__.sanitizeInput('relay-01')).toBe('relay-01')
  })

  it('normalizes base url without trailing slash', () => {
    const env = { VITE_API_BASE_URL: 'http://localhost:3001/api/' }
    expect(__test__.resolveBaseUrl(env)).toBe('http://localhost:3001/api')
  })
})
