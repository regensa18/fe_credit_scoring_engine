import { CircleCheck } from 'lucide-react'
import { useTranslation } from 'react-i18next'
import { Badge } from '@/components/ui/badge'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import type { Preset } from '@/lib/api/types'
import { formatDate } from '@/lib/format'
import { cn } from '@/lib/utils'
import { ARCHETYPE_ICONS } from './archetypeIcon'
import { ExpectedBadge } from './ExpectedBadge'

interface Props {
  preset: Preset
  businessLabel: string
  selected: boolean
  disabled: boolean
  onSelect: () => void
}

/**
 * One merchant type. The whole card is a single large button (FE-004, FE-008). Tapping it only
 * selects it; the step's "Lanjut" button generates the data (FE-014).
 */
export function PresetCard({ preset, businessLabel, selected, disabled, onSelect }: Props) {
  const { t, i18n } = useTranslation()
  const { params } = preset
  const Icon = ARCHETYPE_ICONS[params.archetype] ?? CircleCheck

  return (
    <button
      type="button"
      onClick={onSelect}
      disabled={disabled}
      aria-pressed={selected}
      className="rounded-xl text-left focus-visible:outline-3 focus-visible:outline-ring disabled:cursor-wait"
    >
      <Card
        className={cn(
          'h-full transition-[box-shadow,transform] duration-200 hover:shadow-md motion-safe:active:scale-[0.99]',
          selected && 'ring-3 ring-primary',
        )}
      >
        <CardHeader>
          <div className="flex items-start justify-between gap-3">
            <span className="flex size-12 items-center justify-center rounded-lg bg-primary/10 text-primary">
              <Icon className="size-7" aria-hidden />
            </span>
            {selected && (
              <Badge>
                <CircleCheck aria-hidden /> {t('dataset.selected')}
              </Badge>
            )}
          </div>
          <CardTitle className="text-lg">
            {t(`archetypes.${params.archetype}.name`)} · {businessLabel}
          </CardTitle>
          <CardDescription className="text-base">{t(`archetypes.${params.archetype}.desc`)}</CardDescription>
        </CardHeader>
        <CardContent className="flex flex-wrap gap-2">
          <Badge variant="outline">{t(`scales.${params.scale}`)}</Badge>
          {params.archetype !== 'event_based' && (
            <Badge variant="outline">{t(`locations.${params.location_type}`)}</Badge>
          )}
          {params.shock && (
            // Long on phones: let this one badge wrap instead of running past the card edge.
            <Badge variant="outline" className="h-auto text-left whitespace-normal">
              {t('dataset.closure', {
                days: params.shock.duration_days,
                date: formatDate(params.shock.date, i18n.language),
              })}
              , {t(`dataset.recovery.${params.shock.recovery}`)}
            </Badge>
          )}
          <ExpectedBadge value={preset.expected_eligible} />
        </CardContent>
      </Card>
    </button>
  )
}
