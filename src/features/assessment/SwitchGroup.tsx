import type { LucideIcon } from 'lucide-react'
import { useId } from 'react'
import { cn } from '@/lib/utils'

/** A labelled group of buttons of which one is on. Icon + word, 48px tall with the group's padding (FE-008). */
export function SwitchGroup<T extends string>({
  label,
  options,
  value,
  onChange,
}: {
  label: string
  options: { value: T; icon: LucideIcon; text: string }[]
  value: T
  onChange: (value: T) => void
}) {
  const id = useId()
  return (
    <div className="flex flex-wrap items-center gap-2">
      <span id={id} className="text-sm font-medium text-muted-foreground">
        {label}
      </span>
      <div role="group" aria-labelledby={id} className="flex rounded-lg border p-1">
        {options.map(({ value: option, icon: Icon, text }) => (
          <button
            key={option}
            type="button"
            onClick={() => onChange(option)}
            aria-pressed={value === option}
            className={cn(
              'flex min-h-10 items-center gap-2 rounded-md px-3 text-sm font-semibold',
              value === option ? 'bg-primary text-primary-foreground' : 'text-muted-foreground',
            )}
          >
            <Icon className="size-4 shrink-0" aria-hidden />
            {text}
          </button>
        ))}
      </div>
    </div>
  )
}
