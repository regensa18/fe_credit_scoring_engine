import { zodResolver } from '@hookform/resolvers/zod'
import { FileCheck2, TriangleAlert } from 'lucide-react'
import type { ReactNode } from 'react'
import { useForm, useWatch } from 'react-hook-form'
import { useTranslation } from 'react-i18next'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { StepNav } from '@/features/wizard/StepNav'
import type { Assessment } from '@/lib/api/types'
import type { AreaComparison } from '@/lib/areaContext'
import { DECISIONS, FINDING_STATUSES, findingKeys, reasonsFor, risksToExplain } from '@/lib/decision'
import { cn } from '@/lib/utils'
import { useWizard } from '@/store/wizard'
import { decisionSchema, startDraft, type DecisionDraft, type DecisionForm } from './schema'
import { useDecisionText } from './useDecisionText'

/** A large radio button: the whole box is the target, and the native dot stays visible (FE-008). */
function Choice({ children, className, ...input }: React.ComponentProps<'input'> & { children: ReactNode }) {
  return (
    <label
      className={cn(
        'flex min-h-12 cursor-pointer items-center gap-3 rounded-lg border border-input px-3 py-2 text-base',
        'has-checked:border-foreground has-checked:bg-muted has-checked:font-semibold has-focus-visible:outline-3 has-focus-visible:outline-ring',
        className,
      )}
    >
      <input type="radio" className="size-5 shrink-0 accent-foreground outline-none" {...input} />
      <span>{children}</span>
    </label>
  )
}

/** FE-025: survey findings, the recommendation, a standard reason, and an explanation when going ahead despite a risk. */
export function DecisionFormView({ assessment, area }: { assessment: Assessment; area: AreaComparison | null }) {
  const { t } = useTranslation()
  const { decisionDraft, saveDraft, recordDecision, goTo } = useWizard()
  const text = useDecisionText(assessment, area)
  const { register, handleSubmit, control, setValue, getValues, formState } = useForm<DecisionDraft, unknown, DecisionForm>({
    resolver: zodResolver(decisionSchema(assessment, area)),
    defaultValues: startDraft(assessment, area, decisionDraft),
  })
  const [decision, findings] = useWatch({ control, name: ['decision', 'findings'] })
  const risks = risksToExplain(assessment, findings, area)
  const mustExplain = decision === 'forward' && risks.length > 0
  const errors = formState.errors
  const error = (id: string, message?: string) =>
    message && (
      <p id={id} role="alert" className="text-base font-medium text-destructive">
        {t(message)}
      </p>
    )

  return (
    <form onSubmit={handleSubmit(recordDecision)} className="space-y-6" noValidate>
      <div>
        <h2 className="text-2xl font-bold">{t('decision.title')}</h2>
        <p className="text-muted-foreground">{t('decision.subtitle')}</p>
      </div>

      <Card>
        <CardHeader>
          <CardTitle className="text-lg">{t('decision.findings')}</CardTitle>
          <CardDescription className="text-base">{t('decision.findingsHint')}</CardDescription>
        </CardHeader>
        <CardContent className="space-y-6">
          {findingKeys(assessment, area).map((key) => (
            <fieldset key={key} className="space-y-3">
              <legend className="text-base">
                <strong className="block">{text.title(key)}</strong>
                {text.question(key)}
              </legend>
              <div className="grid grid-cols-1 gap-2 sm:grid-cols-3">
                {FINDING_STATUSES.map((status) => (
                  <Choice key={status} value={status} {...register(`findings.${key}.status`)}>
                    {text.status(key, status)}
                  </Choice>
                ))}
              </div>
              <Input
                className="h-12 text-base"
                maxLength={150}
                aria-label={`${t('decision.note')}: ${text.title(key)}`}
                placeholder={t('decision.note')}
                {...register(`findings.${key}.note`)}
              />
            </fieldset>
          ))}
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle className="text-lg">{t('decision.recommendation')}</CardTitle>
          <CardDescription className="text-base">{t('decision.recommendationHint')}</CardDescription>
        </CardHeader>
        <CardContent className="space-y-6">
          <fieldset className="space-y-2" aria-describedby="decision-error">
            <legend className="sr-only">{t('decision.recommendation')}</legend>
            <div className="grid grid-cols-1 gap-2 sm:grid-cols-3">
              {DECISIONS.map((d) => (
                // Each decision has its own reasons, so changing it clears the chosen one.
                <Choice key={d} value={d} {...register('decision', { onChange: () => setValue('reason', null) })}>
                  {t(`decision.choices.${d}`)}
                </Choice>
              ))}
            </div>
            {error('decision-error', errors.decision?.message)}
          </fieldset>

          {decision && (
            <fieldset key={decision} className="space-y-2" aria-describedby="reason-error">
              <legend className="mb-2 text-base font-semibold">{t('decision.reason')}</legend>
              {reasonsFor(decision, assessment, findings, area).map((r) => (
                <Choice key={r} value={r} {...register('reason')}>
                  {t(`decision.reasons.${r}`)}
                </Choice>
              ))}
              {error('reason-error', errors.reason?.message)}
            </fieldset>
          )}

          {mustExplain && (
            <div className="space-y-2 rounded-lg border-2 border-amber-500 bg-amber-50 p-4 text-base text-amber-950 dark:bg-amber-950/40 dark:text-amber-50">
              <p className="flex items-start gap-2 font-semibold">
                <TriangleAlert className="mt-0.5 size-5 shrink-0" aria-hidden /> {t('decision.risksTitle')}
              </p>
              <ul className="list-disc space-y-1 pl-9">
                {risks.map((r) => (
                  <li key={`${r.kind}-${r.key}`}>{text.risk(r)}</li>
                ))}
              </ul>
            </div>
          )}

          {decision && (
            <div className="space-y-2">
              <Label htmlFor="explanation" className="text-base">
                {t(mustExplain ? 'decision.explanationRequired' : 'decision.explanationOptional')}
              </Label>
              <textarea
                id="explanation"
                rows={4}
                maxLength={600}
                required={mustExplain}
                aria-invalid={!!errors.explanation}
                aria-describedby="explanation-error"
                className="w-full rounded-lg border border-input bg-background px-3 py-2 text-base focus-visible:outline-3 focus-visible:outline-ring/50"
                {...register('explanation')}
              />
              {error('explanation-error', mustExplain ? errors.explanation?.message : undefined)}
            </div>
          )}

          <div className="space-y-2">
            <Label htmlFor="officerName" className="text-base">
              {t('decision.officerName')}
            </Label>
            <Input
              id="officerName"
              className="h-12 text-base sm:max-w-md"
              maxLength={60}
              aria-invalid={!!errors.officerName}
              aria-describedby="officer-error"
              {...register('officerName')}
            />
            {error('officer-error', errors.officerName?.message)}
          </div>
        </CardContent>
      </Card>

      <StepNav
        onBack={() => {
          saveDraft(getValues())
          goTo(3)
        }}
        nextIsSubmit
        hideNextArrow
        nextLabel={
          <>
            <FileCheck2 aria-hidden /> {t('decision.save')}
          </>
        }
      />
    </form>
  )
}
