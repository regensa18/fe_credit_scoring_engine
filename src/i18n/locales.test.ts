import { describe, expect, it } from 'vitest'
import en from './locales/en.json'
import id from './locales/id.json'

const keys = (o: unknown, prefix = ''): string[] =>
  o && typeof o === 'object' && !Array.isArray(o)
    ? Object.entries(o).flatMap(([k, v]) => keys(v, prefix ? `${prefix}.${k}` : k))
    : [prefix]

describe('locales', () => {
  it('Bahasa Indonesia and English have exactly the same keys', () => {
    expect(keys(en).sort()).toEqual(keys(id).sort())
  })
})
