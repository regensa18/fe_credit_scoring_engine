import { Activity, Minus, Moon, Tent, TrendingDown, TrendingUp, type LucideIcon } from 'lucide-react'

export const ARCHETYPE_ICONS: Record<string, LucideIcon> = {
  steady: Minus,
  growing: TrendingUp,
  declining: TrendingDown,
  volatile: Activity,
  seasonal: Moon,
  event_based: Tent,
}
