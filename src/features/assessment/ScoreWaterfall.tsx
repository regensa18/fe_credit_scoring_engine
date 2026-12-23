import { ArrowDown, ArrowUp, Flag, Target } from 'lucide-react'
import type { ReactNode } from 'react'
import { useTranslation } from 'react-i18next'
import { Card, CardContent, CardHeader, CardDescription, CardTitle } from '@/components/ui/card'
import type { Assessment } from '@/lib/api/types'
import { waterfall } from '@/lib/score'
import { zoneOf } from '@/lib/results'
import { STATUS, ZONE_COLOR } from './status'

const pct = (value: number, max: number) => `${(Math.max(0, Math.min(max, value)) / max) * 100}%`

/** One row: the label on its own line (fits narrow phones), then the bar on a shared 0–max track. */
function Row({ label, value, children }: { label: ReactNode; value: ReactNode; children: ReactNode }) {
  return (
    <li className="space-y-1.5">
      <div className="flex items-baseline justify-between gap-3">
        <span className="flex items-center gap-2 text-base">{label}</span>
        <span className="shrink-0 text-base font-semibold">{value}</span>
      </div>
      <div className="relative h-3.5 rounded-sm" style={{ background: STATUS.track }}>
        {children}
      </div>
    </li>
  )
}

/**
 * FE-007: a horizontal waterfall. Every business starts at the neutral middle, and each scored check
 * moves it up (green) or down (red); the numbers come from lib/score.ts, which reproduces the
 * engine's formula. Each row prints the running total it lands on ("naik ke 67"), so the rows add up
 * to the final score exactly, with no rounded deltas that would not. Dashed lines mark the thresholds.
 */
export function ScoreWaterfall({ assessment }: { assessment: Assessment }) {
  const { t } = useTranslation()
  if (assessment.score === null) return null
  const { scale_max: max } = assessment.scoring
  const { neutral, steps, final } = waterfall(assessment)
  const thresholds = [assessment.scoring.review_threshold, assessment.scoring.eligible_threshold]
  const notCounted = assessment.rules
    .filter((r) => !steps.some((s) => s.rule === r.rule))
    .map((r) => t(`rules.${r.rule}.title`))
    .join(', ')

  const guides = thresholds.map((th) => (
    <span
      key={th}
      className="absolute -inset-y-1 border-l border-dashed border-muted-foreground/60"
      style={{ left: pct(th, max) }}
      aria-hidden
    />
  ))

  return (
    <Card>
      <CardHeader>
        <CardTitle className="text-lg">{t('result.waterfall')}</CardTitle>
        <CardDescription className="text-base">{t('result.waterfallHint', { start: neutral })}</CardDescription>
      </CardHeader>
      <CardContent className="space-y-3">
        <ol className="space-y-4">
          <Row
            label={
              <>
                <Flag className="size-5 text-muted-foreground" aria-hidden /> {t('result.start')}
              </>
            }
            value={neutral}
          >
            {guides}
            <span className="absolute -inset-y-1 w-1 -translate-x-1/2 rounded-full bg-foreground" style={{ left: pct(neutral, max) }} />
          </Row>

          {steps.map((s) => {
            const up = s.delta >= 0
            const lo = Math.min(s.start, s.end)
            const hi = Math.max(s.start, s.end)
            const landsOn = Math.round(Math.max(0, Math.min(max, s.end)))
            const Arrow = up ? ArrowUp : ArrowDown
            return (
              <Row
                key={s.rule}
                label={
                  <>
                    <Arrow className="size-5 shrink-0" style={{ color: up ? STATUS.good : STATUS.critical }} aria-hidden />
                    {t(`rules.${s.rule}.title`)}
                  </>
                }
                value={t(up ? 'result.wentUp' : 'result.wentDown', { value: landsOn })}
              >
                {guides}
                <span
                  className="absolute inset-y-0 rounded-sm"
                  style={{
                    left: pct(lo, max),
                    width: `calc(${pct(hi, max)} - ${pct(lo, max)})`,
                    background: up ? STATUS.good : STATUS.critical,
                  }}
                />
              </Row>
            )
          })}

          <Row
            label={
              <strong className="flex items-center gap-2">
                <Target className="size-5" aria-hidden /> {t('result.final')}
              </strong>
            }
            value={<span className="text-xl">{final}</span>}
          >
            <span
              className="absolute inset-y-0 left-0 rounded-sm"
              style={{ width: pct(final, max), background: ZONE_COLOR[zoneOf(final, assessment.scoring)] }}
            />
            {guides}
          </Row>
        </ol>

        {/* The shared axis: 0, the thresholds and the maximum. */}
        <div className="relative h-5 text-sm text-muted-foreground tabular-nums" aria-hidden>
          {[0, ...thresholds, max].map((v) => (
            <span
              key={v}
              className="absolute -translate-x-1/2 first:translate-x-0 last:-translate-x-full"
              style={{ left: pct(v, max) }}
            >
              {v}
            </span>
          ))}
        </div>

        {notCounted && <p className="text-sm text-muted-foreground">{t('result.notCounted', { rules: notCounted })}</p>}
      </CardContent>
    </Card>
  )
}
