import { useQuery } from '@tanstack/react-query'
import { ChevronRight, CircleCheck, SlidersHorizontal } from 'lucide-react'
import { useState } from 'react'
import { useForm, useWatch, type FieldErrors } from 'react-hook-form'
import { useTranslation } from 'react-i18next'
import { Badge } from '@/components/ui/badge'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { generatorApi } from '@/lib/api/generator'
import type { Catalog, CustomDatasetBody, GlossaryField } from '@/lib/api/types'
import { formatIDR } from '@/lib/format'
import { cn } from '@/lib/utils'
import { ADVANCED_FIELDS, buildBody, isIsoDate, parseDates, parseNumber, type CustomForm } from './buildBody'
import { Field, SelectControl, TextControl } from './fields'

interface Props {
  catalog: Catalog | undefined
  selected: boolean
  disabled: boolean
  onSelect: () => void
  /** The sticky "Lanjut" button submits this form through its `form` attribute. */
  formId: string
  defaultValues: CustomForm
  onGenerate: (body: CustomDatasetBody, values: CustomForm) => void
}

type NumberKind = 'rupiah' | 'decimal' | 'integer'

const addDays = (iso: string, days: number) => {
  const d = new Date(`${iso}T00:00:00Z`)
  if (Number.isNaN(d.getTime())) return iso
  d.setUTCDate(d.getUTCDate() + days)
  return d.toISOString().slice(0, 10)
}

const periodOf = (f: CustomForm) => {
  const start = f.start_date || '2025-01-01'
  return { start, end: addDays(start, (parseNumber(f.days) ?? 365) - 1) }
}

// Hidden fields keep their rules in react-hook-form, so each rule first checks it still applies.
type Active = (f: CustomForm) => boolean
/** A validate rule that fits any field of the form (messages are already translated). */
type Rules = { validate: (raw: unknown, form: CustomForm) => true | string }
const always: Active = () => true
const notEvent: Active = (f) => f.archetype !== 'event_based'
const onlyEvent: Active = (f) => f.archetype === 'event_based'
const withShock: Active = (f) => notEvent(f) && f.hasShock
const withSeasonal: Active = (f) => notEvent(f) && f.hasSeasonal

/**
 * "Atur sendiri" (FE-015): a selectable card like the presets. Selected, it opens a form whose
 * dropdowns list every choice the generator offers (from GET /catalog), each with a sentence on
 * what the chosen option means. Optional settings sit under "Opsi lanjutan"; their labels, help,
 * defaults and limits come from GET /glossary, so they always match what the API accepts.
 */
export function CustomizePanel({
  catalog,
  selected,
  disabled,
  onSelect,
  formId,
  defaultValues,
  onGenerate,
}: Props) {
  const { t, i18n } = useTranslation()
  const lang = i18n.language === 'en' ? 'en' : 'id'
  const glossary = useQuery({
    queryKey: ['glossary', lang],
    queryFn: () => generatorApi.glossary(lang),
    enabled: selected,
    staleTime: Infinity,
  })
  const gloss = (path: string): GlossaryField | undefined =>
    glossary.data?.sections.flatMap((s) => s.fields).find((f) => f.path === path)

  const { register, handleSubmit, control, formState } = useForm<CustomForm>({ defaultValues })
  const v = useWatch({ control }) as CustomForm
  const isEvent = v.archetype === 'event_based'
  const periodEnd = periodOf(v).end
  const err = (name: keyof CustomForm) => formState.errors[name]?.message as string | undefined

  // --- validation helpers (messages are already translated) ---
  const numberRules = (path: string, kind: NumberKind, required = false, active: Active = always): Rules => ({
    validate: (raw, form) => {
      if (!active(form)) return true
      const value = String(raw ?? '')
      if (!value.trim()) return required ? t('customize.errors.required') : true
      const n = parseNumber(value, kind === 'rupiah' ? 'rupiah' : 'decimal')
      if (n === undefined) return t('customize.errors.number')
      if (kind === 'integer' && !Number.isInteger(n)) return t('customize.errors.integer')
      const g = gloss(path)
      if (!g) return true
      const tooLow = g.min !== null && (n < g.min || (g.min_exclusive && n === g.min))
      const tooHigh = g.max !== null && (n > g.max || (g.max_exclusive && n === g.max))
      if (tooLow || tooHigh) {
        return t(g.min_exclusive ? 'customize.errors.rangeAbove' : 'customize.errors.range', {
          min: g.min,
          max: g.max,
        })
      }
      return true
    },
  })
  const inPeriod = (d: string, f: CustomForm) => {
    const { start, end } = periodOf(f)
    return isIsoDate(d) && d >= start && d <= end
  }
  const dateRules = (active: Active): Rules => ({
    validate: (raw, f) =>
      !active(f) || inPeriod(String(raw), f) || t('customize.errors.inPeriod', periodOf(f)),
  })

  // --- dropdown options, from the catalog so they always match the generator ---
  const archetypes =
    catalog?.archetypes.map((a) => ({ value: a.key, label: t(`archetypes.${a.key}.name`) })) ?? []
  const businesses = catalog?.business_types.map((b) => ({ value: b.key, label: b.label })) ?? []
  const scales = catalog?.scales.map((s) => ({ value: s.key, label: t(`scales.${s.key}`) })) ?? []
  const locations =
    catalog?.location_types.map((l) => ({ value: l.key, label: t(`locations.${l.key}`) })) ?? []
  const recoveries = (catalog?.shock_recoveries ?? []).map((r) => ({
    value: r,
    label: t(`customize.recovery.${r}`),
  }))

  const business = catalog?.business_types.find((b) => b.key === v.business_type)
  const scale = catalog?.scales.find((s) => s.key === v.scale)
  const archetypeFits = !business || business.typical_archetypes.includes(v.archetype)

  /** An optional advanced input described entirely by its glossary entry. */
  const advancedInput = (
    name: keyof CustomForm,
    path: string,
    kind: NumberKind | 'text' = 'decimal',
    active: Active = always,
  ) => {
    const g = gloss(path)
    const unit = g?.unit ? ` (${g.unit})` : ''
    const fallback =
      g?.default != null ? t('customize.default', { value: String(g.default) }) : g?.default_note
    const id = `custom-${name}`
    return (
      <Field
        id={id}
        label={`${g?.label ?? path}${unit}`}
        hint={[g?.description, fallback].filter(Boolean).join(' ')}
        error={err(name)}
      >
        <TextControl
          id={id}
          inputMode={kind === 'text' ? 'text' : kind === 'integer' ? 'numeric' : 'decimal'}
          placeholder={g?.example != null ? t('customize.example', { value: String(g.example) }) : undefined}
          {...register(name, kind === 'text' ? {} : numberRules(path, kind, false, active))}
        />
      </Field>
    )
  }

  // An error inside the closed "Opsi lanjutan" would be invisible: open it so the message shows.
  const [advancedOpen, setAdvancedOpen] = useState(false)
  const onInvalid = (errors: FieldErrors<CustomForm>) => {
    if (ADVANCED_FIELDS.some((f) => errors[f])) setAdvancedOpen(true)
  }
  const submit = handleSubmit((values) => onGenerate(buildBody(values), values), onInvalid)

  return (
    <div className="space-y-3">
      <h3 className="text-lg font-semibold">{t('customize.group')}</h3>
      <button
        type="button"
        onClick={onSelect}
        disabled={disabled}
        aria-pressed={selected}
        aria-expanded={selected}
        aria-controls={formId}
        className="w-full rounded-xl text-left focus-visible:outline-3 focus-visible:outline-ring disabled:cursor-wait"
      >
        <Card
          className={cn('transition-shadow duration-200 hover:shadow-md', selected && 'ring-3 ring-primary')}
        >
          <CardHeader>
            <div className="flex items-start justify-between gap-3">
              <span className="flex size-12 items-center justify-center rounded-lg bg-primary/10 text-primary">
                <SlidersHorizontal className="size-7" aria-hidden />
              </span>
              {selected && (
                <Badge>
                  <CircleCheck aria-hidden /> {t('dataset.selected')}
                </Badge>
              )}
            </div>
            <CardTitle className="text-lg">{t('customize.title')}</CardTitle>
            <CardDescription className="text-base">{t('customize.desc')}</CardDescription>
          </CardHeader>
        </Card>
      </button>

      {selected && (
        <Card>
          <CardContent className="pt-6">
            <form id={formId} onSubmit={submit} noValidate className="space-y-6">
              <fieldset disabled={disabled} className="grid grid-cols-1 gap-5 md:grid-cols-2 md:gap-6">
                <legend className="sr-only">{t('customize.general')}</legend>

                <Field
                  id="custom-archetype"
                  label={t('customize.fields.archetype')}
                  hint={
                    <>
                      {t(`archetypes.${v.archetype}.desc`)}
                      {!archetypeFits && <> {t('customize.hints.unusual', { business: business?.label })}</>}
                    </>
                  }
                >
                  <SelectControl id="custom-archetype" options={archetypes} {...register('archetype')} />
                </Field>

                <Field
                  id="custom-business"
                  label={t('customize.fields.businessType')}
                  hint={
                    business &&
                    t('customize.hints.business', {
                      mcc: business.mcc,
                      archetypes: business.typical_archetypes
                        .map((a) => t(`archetypes.${a}.name`))
                        .join(', '),
                    })
                  }
                >
                  <SelectControl id="custom-business" options={businesses} {...register('business_type')} />
                </Field>

                <Field
                  id="custom-scale"
                  label={t('customize.fields.scale')}
                  hint={
                    scale &&
                    t(isEvent ? 'customize.hints.scaleEvent' : 'customize.hints.scale', {
                      revenue: formatIDR(scale.base_daily_revenue),
                      tx: scale.mean_tx_per_day,
                    })
                  }
                >
                  <SelectControl id="custom-scale" options={scales} {...register('scale')} />
                </Field>

                {/* Event-based merchants ignore location, so the choice is hidden for them. */}
                {!isEvent && (
                  <Field
                    id="custom-location"
                    label={t('customize.fields.location')}
                    hint={t(`customize.hints.locations.${v.location_type}`)}
                  >
                    <SelectControl id="custom-location" options={locations} {...register('location_type')} />
                  </Field>
                )}

                <Field
                  id="custom-days"
                  label={t('customize.fields.days')}
                  hint={t('customize.hints.days', { end: periodEnd })}
                  error={err('days')}
                >
                  <TextControl
                    id="custom-days"
                    inputMode="numeric"
                    {...register('days', numberRules('general.days', 'integer', true))}
                  />
                </Field>

                <Field id="custom-start" label={t('customize.fields.startDate')} error={err('start_date')}>
                  <TextControl
                    id="custom-start"
                    type="date"
                    {...register('start_date', {
                      validate: (d) => isIsoDate(String(d)) || t('customize.errors.date'),
                    })}
                  />
                </Field>

                {!isEvent && (
                  <div className="space-y-4 md:col-span-2">
                    <label className="flex min-h-12 cursor-pointer items-center gap-3 text-base font-medium">
                      <input type="checkbox" className="size-6 accent-primary" {...register('hasShock')} />
                      {t('customize.fields.hasShock')}
                    </label>
                    {v.hasShock && (
                      <div className="grid grid-cols-1 gap-5 rounded-lg border p-4 md:grid-cols-3">
                        <Field
                          id="custom-shock-date"
                          label={t('customize.fields.shockDate')}
                          error={err('shock_date')}
                        >
                          <TextControl
                            id="custom-shock-date"
                            type="date"
                            {...register('shock_date', dateRules(withShock))}
                          />
                        </Field>
                        <Field
                          id="custom-shock-days"
                          label={t('customize.fields.shockDays')}
                          error={err('shock_duration_days')}
                        >
                          <TextControl
                            id="custom-shock-days"
                            inputMode="numeric"
                            {...register(
                              'shock_duration_days',
                              numberRules('general.shock.duration_days', 'integer', true, withShock),
                            )}
                          />
                        </Field>
                        <Field
                          id="custom-recovery"
                          label={t('customize.fields.recovery')}
                          hint={t(`customize.hints.recovery.${v.shock_recovery}`)}
                        >
                          <SelectControl
                            id="custom-recovery"
                            options={recoveries}
                            {...register('shock_recovery')}
                          />
                        </Field>
                      </div>
                    )}
                  </div>
                )}
              </fieldset>

              <details
                open={advancedOpen}
                onToggle={(e) => setAdvancedOpen(e.currentTarget.open)}
                className="group rounded-lg border"
              >
                <summary className="flex min-h-12 cursor-pointer list-none items-center gap-2 px-4 font-semibold [&::-webkit-details-marker]:hidden">
                  <ChevronRight className="size-5 transition-transform group-open:rotate-90" aria-hidden />
                  {t('customize.advanced')}
                </summary>
                <fieldset disabled={disabled} className="space-y-6 px-4 pb-4">
                  <legend className="sr-only">{t('customize.advanced')}</legend>
                  <p className="text-sm text-muted-foreground">{t('customize.advancedHint')}</p>
                  {glossary.isError && (
                    <p role="alert" className="text-sm text-destructive">
                      {t('customize.glossaryError')}
                    </p>
                  )}

                  <AdvancedGroup title={t('customize.groups.identity')}>
                    {advancedInput('business_name', 'advanced.merchant.business_name', 'text')}
                    {advancedInput('merchant_id', 'advanced.merchant.merchant_id', 'text')}
                    {advancedInput('seed', 'advanced.seed', 'integer')}
                  </AdvancedGroup>

                  <AdvancedGroup title={t('customize.groups.volume')}>
                    {advancedInput('base_daily_revenue', 'advanced.volume.base_daily_revenue', 'rupiah')}
                    {advancedInput('mean_tx_per_day', 'advanced.volume.mean_tx_per_day', 'integer')}
                    {advancedInput('amount_spread_sigma', 'advanced.volume.amount_spread_sigma')}
                  </AdvancedGroup>

                  {isEvent ? (
                    <AdvancedGroup title={t('customize.groups.event')}>
                      {advancedInput('n_events', 'advanced.event.n_events', 'integer', onlyEvent)}
                      {advancedInput('event_revenue', 'advanced.event.event_revenue', 'rupiah', onlyEvent)}
                      {advancedInput('duration_min', 'advanced.event.duration_min', 'integer', onlyEvent)}
                      {advancedInput('duration_max', 'advanced.event.duration_max', 'integer', onlyEvent)}
                      {advancedInput('event_noise_sigma', 'advanced.event.noise_sigma', 'decimal', onlyEvent)}
                    </AdvancedGroup>
                  ) : (
                    <>
                      <AdvancedGroup title={t('customize.groups.pattern')} note={t('customize.patternNote')}>
                        {advancedInput('trend_slope', 'advanced.pattern.trend_slope', 'decimal', notEvent)}
                        {advancedInput('noise_sigma', 'advanced.pattern.noise_sigma', 'decimal', notEvent)}
                      </AdvancedGroup>

                      <div className="space-y-4">
                        <label className="flex min-h-12 cursor-pointer items-center gap-3 text-base font-medium">
                          <input
                            type="checkbox"
                            className="size-6 accent-primary"
                            {...register('hasSeasonal')}
                          />
                          {t('customize.fields.hasSeasonal')}
                        </label>
                        {v.hasSeasonal && (
                          <div className="grid grid-cols-1 gap-5 rounded-lg border p-4 md:grid-cols-3">
                            <Field
                              id="custom-peak"
                              label={gloss('advanced.pattern.seasonal.peak_date')?.label ?? 'peak_date'}
                              hint={gloss('advanced.pattern.seasonal.peak_date')?.description}
                              error={err('peak_date')}
                            >
                              <TextControl
                                id="custom-peak"
                                type="date"
                                {...register('peak_date', dateRules(withSeasonal))}
                              />
                            </Field>
                            {advancedInput(
                              'amplitude',
                              'advanced.pattern.seasonal.amplitude',
                              'decimal',
                              withSeasonal,
                            )}
                            {advancedInput(
                              'width_days',
                              'advanced.pattern.seasonal.width_days',
                              'integer',
                              withSeasonal,
                            )}
                          </div>
                        )}
                      </div>

                      <Field
                        id="custom-holidays"
                        label={gloss('advanced.holidays')?.label ?? 'holidays'}
                        hint={[gloss('advanced.holidays')?.description, t('customize.hints.holidays')]
                          .filter(Boolean)
                          .join(' ')}
                        error={err('holidays')}
                      >
                        <TextControl
                          id="custom-holidays"
                          placeholder="2025-03-31, 2025-04-01"
                          {...register('holidays', {
                            validate: (raw, f) => {
                              if (!notEvent(f)) return true
                              const bad = parseDates(String(raw)).find((d) => !inPeriod(d, f))
                              return !bad || t('customize.errors.holiday', { date: bad, ...periodOf(f) })
                            },
                          })}
                        />
                      </Field>
                    </>
                  )}
                </fieldset>
              </details>
            </form>
          </CardContent>
        </Card>
      )}
    </div>
  )
}

function AdvancedGroup({
  title,
  note,
  children,
}: {
  title: string
  note?: string
  children: React.ReactNode
}) {
  return (
    <section className="space-y-4">
      <div>
        <h4 className="font-semibold">{title}</h4>
        {note && <p className="text-sm text-muted-foreground">{note}</p>}
      </div>
      <div className="grid grid-cols-1 gap-5 md:grid-cols-2 md:gap-6">{children}</div>
    </section>
  )
}
