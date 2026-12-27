import { CircleCheck, CircleHelp, CircleX, Eye, type LucideIcon } from 'lucide-react'
import type { Decision } from '@/lib/api/types'
import type { Zone } from '@/lib/results'

/**
 * Status colours (dataviz reference status palette). They always appear with an icon and a word,
 * never alone (FE-008): warning yellow is below 3:1 contrast on white by design.
 * The values live in index.css so dark mode can retune them (FE-016).
 */
export const STATUS = {
  good: 'var(--status-good)',
  warning: 'var(--status-warning)',
  critical: 'var(--status-critical)',
  track: 'var(--status-track)',
} as const

export const ZONE_COLOR: Record<Zone, string> = { low: STATUS.critical, review: STATUS.warning, good: STATUS.good }
export const ZONE_ICON: Record<Zone, LucideIcon> = { low: CircleX, review: Eye, good: CircleCheck }

/** The verdict banner shares the gauge's icons, so "green tick" means the same thing everywhere. */
export const DECISION_STYLE: Record<Decision, { icon: LucideIcon; className: string }> = {
  eligible: { icon: CircleCheck, className: 'border-green-600 bg-green-50 text-green-950 dark:border-green-500 dark:bg-green-950/40 dark:text-green-50' },
  manual_review: { icon: Eye, className: 'border-amber-500 bg-amber-50 text-amber-950 dark:bg-amber-950/40 dark:text-amber-50' },
  not_eligible: { icon: CircleX, className: 'border-red-600 bg-red-50 text-red-950 dark:border-red-500 dark:bg-red-950/40 dark:text-red-50' },
  not_assessed: { icon: CircleHelp, className: 'border-slate-400 bg-slate-50 text-slate-950 dark:border-slate-500 dark:bg-slate-900 dark:text-slate-50' },
}
