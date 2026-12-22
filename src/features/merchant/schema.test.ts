import { describe, expect, it } from 'vitest'
import type { Dataset } from '@/lib/api/types'
import { autofill, merchantSchema } from './schema'

const dataset = {
  suggested_profile: {
    business_name: 'Toko Sembako MI-1',
    business_type: 'warung_sembako',
    business_type_label: 'Toko Sembako',
    mcc: '5411',
    scale: 'UMI',
    location_type: 'residential',
  },
} as Dataset

describe('merchant form', () => {
  it('autofill produces a valid profile', () => {
    expect(merchantSchema.safeParse(autofill(dataset)).success).toBe(true)
  })

  it('rejects an empty business name and negative years', () => {
    const result = merchantSchema.safeParse({ ...autofill(dataset), businessName: ' ', yearsOperated: -1 })
    expect(result.success).toBe(false)
    expect(result.error?.issues.map((i) => i.message)).toEqual(['merchant.errors.required', 'merchant.errors.years'])
  })
})
