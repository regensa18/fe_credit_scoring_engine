import { ENGINE_BASE, request } from './http'
import type { Assessment, RulesResponse } from './types'

export interface AssessInput {
  csv: Blob
  filename: string
  asOf: string
  yearsOperated?: number
  location?: string
}

export const engineApi = {
  rules: () => request<RulesResponse>(`${ENGINE_BASE}/rules`),
  assess: ({ csv, filename, asOf, yearsOperated, location }: AssessInput) => {
    const form = new FormData()
    form.append('file', csv, filename)
    form.append('as_of', asOf)
    if (yearsOperated !== undefined) form.append('years_operated', String(yearsOperated))
    if (location) form.append('location', location)
    return request<Assessment>(`${ENGINE_BASE}/assessments`, { method: 'POST', body: form })
  },
}
