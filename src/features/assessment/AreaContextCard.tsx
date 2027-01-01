import { Info, MapPin, MessageCircleQuestion } from 'lucide-react'
import { useTranslation } from 'react-i18next'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import type { AreaComparison } from '@/lib/areaContext'
import { cn } from '@/lib/utils'
import { useAreaText } from './useAreaText'

const W = 300
const H = 90

/** Shop (solid) and surrounding shops (dashed) over the same months. The figures below say the same in words. */
function Lines({ shop, area }: { shop: number[]; area: number[] }) {
  const max = Math.max(...shop, ...area)
  const points = (v: number[]) =>
    v.map((y, i) => `${(i / (v.length - 1)) * W},${H - 2 - (y / max) * (H - 4)}`).join(' ')
  const line = { fill: 'none', strokeWidth: 2, vectorEffect: 'non-scaling-stroke' as const }
  return (
    <svg viewBox={`0 0 ${W} ${H}`} preserveAspectRatio="none" aria-hidden className="h-24 w-full border-b border-muted-foreground/60">
      <polyline points={points(area)} {...line} className="stroke-muted-foreground" strokeDasharray="5 4" />
      <polyline points={points(shop)} {...line} stroke="var(--series-sales)" />
    </svg>
  )
}

function Change({ label, value, dashed }: { label: string; value: string; dashed?: boolean }) {
  return (
    <div className="flex items-center gap-2">
      <span
        aria-hidden
        className={cn('w-6 shrink-0 border-t-2', dashed && 'border-dashed border-muted-foreground')}
        style={dashed ? undefined : { borderColor: 'var(--series-sales)' }}
      />
      <dt>{label}</dt>
      <dd className="ml-auto text-right font-semibold">{value}</dd>
    </div>
  )
}

/**
 * FE-027: the same merchant in two fictional areas. The area changes how the fall reads and what to ask
 * during the survey, never the score. The chosen area's question goes along to step 4 and the trail.
 */
export function AreaContextCard({
  areas,
  value,
  onChange,
}: {
  areas: AreaComparison[]
  value: string | null
  onChange: (key: string | null) => void
}) {
  const { t } = useTranslation()
  const text = useAreaText()
  return (
    <Card>
      <CardHeader>
        <CardTitle className="flex items-center gap-2 text-lg">
          <MapPin className="size-6 shrink-0" aria-hidden /> {t('result.area.title')}
        </CardTitle>
        <CardDescription className="text-base">{t('result.area.hint')}</CardDescription>
      </CardHeader>
      <CardContent className="space-y-4 text-base">
        <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
          {areas.map((c) => {
            const selected = value === c.key
            return (
              <section
                key={c.key}
                aria-label={text.name(c)}
                className={cn('flex flex-col gap-3 rounded-lg border-2 p-4', selected ? 'border-foreground bg-muted' : 'border-border')}
              >
                <div>
                  <h4 className="font-semibold">{text.name(c)}</h4>
                  <p className="text-muted-foreground">{text.note(c)}</p>
                </div>
                {c.lines && <Lines {...c.lines} />}
                <dl className="space-y-1">
                  <Change label={t('result.area.shop')} value={text.change(c.shopChange)} />
                  <Change dashed label={t('result.area.around')} value={text.change(c.areaChange)} />
                </dl>
                <p className="text-lg font-semibold">{text.reading(c)}</p>
                <p className="flex items-start gap-2">
                  <MessageCircleQuestion className="mt-0.5 size-5 shrink-0 text-amber-700 dark:text-amber-400" aria-hidden />
                  {text.question(c)}
                </p>
                <Button
                  size="xl"
                  variant={selected ? 'default' : 'outline'}
                  aria-pressed={selected}
                  aria-label={`${t('result.area.use')}: ${text.name(c)}`}
                  className="mt-auto w-full"
                  onClick={() => onChange(selected ? null : c.key)}
                >
                  {t(selected ? 'result.area.used' : 'result.area.use')}
                </Button>
              </section>
            )
          })}
        </div>
        <p className="flex items-start gap-2 font-medium">
          <Info className="mt-0.5 size-5 shrink-0" aria-hidden /> {t('result.area.noScoreChange')}
        </p>
      </CardContent>
    </Card>
  )
}
