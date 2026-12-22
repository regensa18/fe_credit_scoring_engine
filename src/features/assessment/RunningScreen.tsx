import { CircleCheck, LoaderCircle } from 'lucide-react'
import { useEffect, useState } from 'react'
import { useTranslation } from 'react-i18next'
import { Card, CardContent } from '@/components/ui/card'
import { Progress } from '@/components/ui/progress'
import { cn } from '@/lib/utils'
import { MIN_LOADING_MS } from './useAssessment'

/** Short loading screen with three staged messages (FE-006). */
export function RunningScreen() {
  const { t } = useTranslation()
  const steps = t('running.steps', { returnObjects: true }) as string[]
  const [stage, setStage] = useState(0)

  useEffect(() => {
    const id = setInterval(() => setStage((s) => Math.min(s + 1, steps.length - 1)), MIN_LOADING_MS / steps.length)
    return () => clearInterval(id)
  }, [steps.length])

  return (
    <Card>
      <CardContent className="space-y-6 py-10" role="status" aria-live="polite">
        <h2 className="text-center text-2xl font-bold">{t('running.title')}</h2>
        <Progress value={((stage + 1) / steps.length) * 100} />
        <ul className="mx-auto max-w-sm space-y-3">
          {steps.map((label, i) => (
            <li key={label} className={cn('flex items-center gap-3 text-lg', i > stage && 'text-muted-foreground')}>
              {i < stage ? (
                <CircleCheck className="size-6 text-primary" aria-hidden />
              ) : i === stage ? (
                <LoaderCircle className="size-6 animate-spin" aria-hidden />
              ) : (
                <span className="size-6" />
              )}
              {label}
            </li>
          ))}
        </ul>
      </CardContent>
    </Card>
  )
}
