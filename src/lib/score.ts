import type { Assessment } from './api/types'

export interface WaterfallStep {
  rule: string
  start: number
  end: number
  delta: number
}

/**
 * Rebuilds the engine's score as a waterfall (engine TD-015):
 *   score = scale_max * (total + best) / (2 * best)
 * so it starts at scale_max / 2 and each applicable rule moves it by points * scale_max / (2 * best).
 */
export function waterfall(a: Assessment): { neutral: number; steps: WaterfallStep[]; final: number } {
  const { scale_max, best_possible } = a.scoring
  const neutral = scale_max / 2
  let current = neutral
  const steps: WaterfallStep[] = []
  if (best_possible > 0) {
    for (const r of a.rules.filter((r) => r.applicable && r.max_points > 0)) {
      const delta = (r.points * scale_max) / (2 * best_possible)
      steps.push({ rule: r.rule, start: current, end: current + delta, delta })
      current += delta
    }
  }
  return { neutral, steps, final: Math.max(0, Math.min(scale_max, Math.round(current))) }
}
