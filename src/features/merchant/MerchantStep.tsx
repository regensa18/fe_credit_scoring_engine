import { zodResolver } from '@hookform/resolvers/zod'
import { Info, Play, Wand2 } from 'lucide-react'
import { useForm } from 'react-hook-form'
import { useTranslation } from 'react-i18next'
import { Alert, AlertDescription } from '@/components/ui/alert'
import { Button } from '@/components/ui/button'
import { Card, CardContent } from '@/components/ui/card'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { DatasetPreview } from '@/features/dataset/DatasetPreview'
import { StepNav } from '@/features/wizard/StepNav'
import { useWizard } from '@/store/wizard'
import { autofill, LOCATIONS, merchantSchema, SCALES, type MerchantForm } from './schema'

const selectClass =
  'h-12 w-full rounded-lg border border-input bg-background px-3 text-base focus-visible:outline-3 focus-visible:outline-ring/50'

export function MerchantStep() {
  const { t } = useTranslation()
  const { dataset, profile, submitProfile, goTo } = useWizard()

  const form = useForm<MerchantForm>({
    resolver: zodResolver(merchantSchema),
    defaultValues: (profile as MerchantForm | null) ?? {
      businessName: '',
      ownerName: '',
      businessType: '',
      scale: (dataset?.params.scale as MerchantForm['scale']) ?? 'UMI',
      location: (dataset?.params.location_type as MerchantForm['location']) ?? 'residential',
      city: '',
      yearsOperated: 0,
    },
  })
  const { register, handleSubmit, reset, formState } = form
  const err = (name: keyof MerchantForm) => {
    const message = formState.errors[name]?.message
    return message ? <p className="text-sm font-medium text-destructive">{t(message)}</p> : null
  }

  const field = (name: keyof MerchantForm, label: string, input: React.ReactNode) => (
    <div className="space-y-2">
      <Label htmlFor={name} className="text-base">
        {label}
      </Label>
      {input}
      {err(name)}
    </div>
  )

  return (
    <form onSubmit={handleSubmit(submitProfile)} className="space-y-6" noValidate>
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h2 className="text-2xl font-bold">{t('merchant.title')}</h2>
          <p className="text-muted-foreground">{t('merchant.subtitle')}</p>
        </div>
        {dataset && (
          <Button
            type="button"
            variant="secondary"
            size="xl"
            className="w-full sm:w-auto"
            onClick={() => reset(autofill(dataset) as MerchantForm)}
          >
            <Wand2 aria-hidden /> {t('merchant.autofill')}
          </Button>
        )}
      </div>

      {dataset && <DatasetPreview dataset={dataset} />}

      <Alert>
        <Info aria-hidden />
        <AlertDescription className="text-base">{t('merchant.note')}</AlertDescription>
      </Alert>

      <Card>
        <CardContent className="grid grid-cols-1 gap-5 pt-6 md:grid-cols-2 md:gap-6">
          {field('businessName', t('merchant.fields.businessName'), <Input id="businessName" className="h-12 text-base" placeholder={t('merchant.placeholders.businessName')} {...register('businessName')} />)}
          {field('ownerName', t('merchant.fields.ownerName'), <Input id="ownerName" className="h-12 text-base" placeholder={t('merchant.placeholders.ownerName')} {...register('ownerName')} />)}
          {field('businessType', t('merchant.fields.businessType'), <Input id="businessType" className="h-12 text-base" placeholder={t('merchant.placeholders.businessType')} {...register('businessType')} />)}
          {field(
            'scale',
            t('merchant.fields.scale'),
            <select id="scale" className={selectClass} {...register('scale')}>
              {SCALES.map((s) => (
                <option key={s} value={s}>{t(`scales.${s}`)}</option>
              ))}
            </select>,
          )}
          {field(
            'location',
            t('merchant.fields.location'),
            <select id="location" className={selectClass} {...register('location')}>
              {LOCATIONS.map((l) => (
                <option key={l} value={l}>{t(`locations.${l}`)}</option>
              ))}
            </select>,
          )}
          {field('city', t('merchant.fields.city'), <Input id="city" className="h-12 text-base" placeholder={t('merchant.placeholders.city')} {...register('city')} />)}
          {field(
            'yearsOperated',
            t('merchant.fields.yearsOperated'),
            <Input id="yearsOperated" type="number" inputMode="decimal" placeholder={t('merchant.placeholders.yearsOperated')} min={0} max={100} step={0.5} className="h-12 text-base" {...register('yearsOperated', { valueAsNumber: true })} />,
          )}
        </CardContent>
      </Card>

      <StepNav
        onBack={() => goTo(1)}
        nextIsSubmit
        nextLabel={
          <>
            <Play aria-hidden /> {t('merchant.run')}
          </>
        }
      />
    </form>
  )
}
