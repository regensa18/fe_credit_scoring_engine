import { ShieldAlert } from 'lucide-react'
import { useTranslation } from 'react-i18next'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import type { Assessment } from '@/lib/api/types'
import { categoryOf, type Zone } from '@/lib/results'
import { cn } from '@/lib/utils'
import { ZONE_COLOR, ZONE_ICON } from './status'

// Geometry in SVG units; the SVG scales to the card width, so it works from phone to desktop.
const W = 220
const CX = 110
const CY = 122
const R = 86
const STROKE = 22
const GAP = 1.2 // score units left blank between zones: the 2px surface gap between fills

/** Point on the arc for a score: 0 is the left end, max the right end, over the top. */
function point(score: number, max: number, radius = R) {
  const angle = Math.PI * (1 - score / max)
  return { x: CX + radius * Math.cos(angle), y: CY - radius * Math.sin(angle) }
}

function arc(from: number, to: number, max: number) {
  const a = point(from, max)
  const b = point(to, max)
  return `M ${a.x.toFixed(2)} ${a.y.toFixed(2)} A ${R} ${R} 0 0 1 ${b.x.toFixed(2)} ${b.y.toFixed(2)}`
}

/**
 * FE-007: a semicircle gauge. The score is the hero number; three labelled zones use the engine's
 * thresholds; the zone of the engine's decision is drawn at full strength and the others are faded.
 * The legend below repeats each zone as icon + word + range, so colour is never the only cue.
 */
export function ScoreGauge({ assessment }: { assessment: Assessment }) {
  const { t } = useTranslation()
  const { score, scoring } = assessment
  if (score === null) return null

  const max = scoring.scale_max
  // The decision's zone, not the score's (FE-021): a blocker keeps a 100 out of "Layak".
  const current = categoryOf(assessment)
  const zones: { zone: Zone; from: number; to: number }[] = [
    { zone: 'low', from: 0, to: scoring.review_threshold },
    { zone: 'review', from: scoring.review_threshold, to: scoring.eligible_threshold },
    { zone: 'good', from: scoring.eligible_threshold, to: max },
  ]
  const marker = point(score, max)
  const ticks = [scoring.review_threshold, scoring.eligible_threshold]
  const blockers = assessment.approval_blocked_by.map((r) => t(`rules.${r}.title`)).join(', ')

  return (
    <Card>
      <CardHeader>
        <CardTitle className="text-lg">{t('result.score')}</CardTitle>
      </CardHeader>
      <CardContent className="space-y-4">
        <svg
          viewBox={`0 0 ${W} 156`}
          className="mx-auto block w-full max-w-sm"
          role="img"
          aria-label={t('result.gaugeLabel', { score, max, zone: t(`result.zones.${current}`) })}
        >
          {zones.map(({ zone, from, to }) => (
            <path
              key={zone}
              d={arc(from === 0 ? 0 : from + GAP / 2, to === max ? max : to - GAP / 2, max)}
              fill="none"
              stroke={ZONE_COLOR[zone]}
              strokeWidth={STROKE}
              opacity={zone === current ? 1 : 0.3}
            />
          ))}
          {/* Threshold ticks outside the arc, and the two ends under it. */}
          {ticks.map((th) => {
            const p = point(th, max, R + STROKE / 2 + 16)
            return (
              <text key={th} x={p.x} y={p.y} textAnchor="middle" dominantBaseline="middle" className="fill-muted-foreground text-[10px]">
                {th}
              </text>
            )
          })}
          <text x={CX - R} y={CY + 28} textAnchor="middle" className="fill-muted-foreground text-[10px]">
            0
          </text>
          <text x={CX + R} y={CY + 28} textAnchor="middle" className="fill-muted-foreground text-[10px]">
            {max}
          </text>
          {/* The score marker: a dot in the text colour, ringed in the card colour so it stands off any zone colour. */}
          <circle cx={marker.x} cy={marker.y} r={STROKE / 2 + 1} className="fill-foreground stroke-card" strokeWidth={3} />
          <text x={CX} y={CY - 14} textAnchor="middle" className="fill-foreground text-[52px] font-bold">
            {score}
          </text>
          <text x={CX} y={CY + 10} textAnchor="middle" className="fill-muted-foreground text-[12px]">
            {t('result.scoreOutOf', { max })}
          </text>
        </svg>

        <ul className="grid grid-cols-1 gap-2 sm:grid-cols-3">
          {zones.map(({ zone, from, to }) => {
            const Icon = ZONE_ICON[zone]
            const active = zone === current
            return (
              <li
                key={zone}
                aria-current={active ? 'true' : undefined}
                className={cn(
                  'flex items-center gap-2 rounded-lg border px-3 py-2 sm:flex-col sm:gap-1 sm:text-center',
                  active ? 'border-2 border-foreground font-semibold' : 'text-muted-foreground',
                )}
              >
                <Icon className="size-5 shrink-0" style={{ color: ZONE_COLOR[zone] }} aria-hidden />
                <span className="flex-1 text-base leading-tight">{t(`result.zones.${zone}`)}</span>
                <span className="text-sm tabular-nums">
                  {from}–{zone === 'good' ? to : to - 1}
                </span>
              </li>
            )
          })}
        </ul>

        {blockers && (
          <p className="flex items-start gap-2 rounded-lg bg-amber-50 p-3 text-base text-amber-950 dark:bg-amber-950/40 dark:text-amber-50">
            <ShieldAlert className="mt-0.5 size-5 shrink-0" aria-hidden />
            {t('result.blockedBy', { rules: blockers })}
          </p>
        )}
      </CardContent>
    </Card>
  )
}
