/** What a credit history says about the merchant; also the i18n key under result.conventional.stories. */
export type CreditStory = 'none' | 'clean' | 'late'

export interface CreditHistory {
  story: CreditStory
  /** Payment quality per month, oldest first, 1 (Lancar) to 5 (Macet). Empty without a loan. */
  quality: number[]
  longestDelayDays: number
}

const months = (count: number, quality: number) => Array<number>(count).fill(quality)

const NONE: CreditHistory = { story: 'none', quality: [], longestDelayDays: 0 }
const CLEAN: CreditHistory = { story: 'clean', quality: months(24, 1), longestDelayDays: 0 }
const LATE: CreditHistory = { story: 'late', quality: [...months(21, 1), ...months(3, 2)], longestDelayDays: 45 }

/**
 * FE-028: made-up credit histories for the sample merchants. They cannot be worked out from the engine's
 * result: a credit history knows loans, not QRIS sales. Real ones would come from a credit bureau.
 */
const HISTORIES: Record<string, CreditHistory> = {
  'steady-coffee_shop-UKE-2': CLEAN,
  'declining-photocopy_shop-UMI-4': CLEAN,
  'seasonal-fried_chicken_stall-UMI-3-shock': CLEAN,
  'growing-coffee_shop-UME-3': LATE,
}

/** Any other merchant, also one from "Atur sendiri", never had a loan. */
export const creditHistoryFor = (presetId: string | null): CreditHistory => (presetId && HISTORIES[presetId]) || NONE

/** The month (YYYY-MM) that lies `back` months before the date's month. */
export function monthBefore(iso: string, back: number): string {
  const index = Number(iso.slice(0, 4)) * 12 + Number(iso.slice(5, 7)) - 1 - back
  return `${Math.floor(index / 12)}-${String((index % 12) + 1).padStart(2, '0')}`
}
