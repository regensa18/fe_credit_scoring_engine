import { z } from 'zod'
import type { Dataset } from '@/lib/api/types'
import type { MerchantProfile } from '@/store/wizard'

export const SCALES = ['UMI', 'UKE', 'UME'] as const
export const LOCATIONS = ['residential', 'office_district', 'attraction', 'market'] as const

// Messages are i18n keys, translated where they are shown.
export const merchantSchema = z.object({
  businessName: z.string().trim().min(1, 'merchant.errors.required'),
  ownerName: z.string().trim(),
  businessType: z.string().trim().min(1, 'merchant.errors.required'),
  scale: z.enum(SCALES),
  location: z.enum(LOCATIONS),
  city: z.string().trim(),
  yearsOperated: z.number({ error: 'merchant.errors.years' }).min(0, 'merchant.errors.years').max(100, 'merchant.errors.years'),
})

export type MerchantForm = z.infer<typeof merchantSchema>

/** "Isi otomatis": values from the dataset, plus clearly generic example values for the rest. */
export function autofill(dataset: Dataset): MerchantProfile {
  const p = dataset.suggested_profile
  return {
    businessName: p.business_name,
    ownerName: 'Pemilik Contoh',
    businessType: p.business_type_label,
    scale: p.scale,
    location: p.location_type,
    city: 'Jakarta',
    yearsOperated: 3,
  }
}
