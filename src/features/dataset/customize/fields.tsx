import type { ReactNode } from 'react'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { cn } from '@/lib/utils'

export const selectClass =
  'h-12 w-full rounded-lg border border-input bg-background px-3 text-base focus-visible:outline-3 focus-visible:outline-ring/50'

interface FieldProps {
  id: string
  label: ReactNode
  /** Plain-language help under the control (e.g. what the chosen option means). */
  hint?: ReactNode
  error?: string
  children: ReactNode
  className?: string
}

/** Label on top, control, then help text and any error. Help is tied to the control for screen readers. */
export function Field({ id, label, hint, error, children, className }: FieldProps) {
  return (
    <div className={cn('space-y-2', className)}>
      <Label htmlFor={id} className="text-base">
        {label}
      </Label>
      {children}
      {hint && (
        <p id={`${id}-hint`} className="text-sm text-muted-foreground">
          {hint}
        </p>
      )}
      {error && (
        <p role="alert" className="text-sm font-medium text-destructive">
          {error}
        </p>
      )}
    </div>
  )
}

export interface Option {
  value: string
  label: string
}

/** A native <select> (FE-008: large, works with every screen reader and phone picker). */
export function SelectControl({
  id,
  options,
  ...rest
}: { id: string; options: Option[] } & React.ComponentProps<'select'>) {
  return (
    <select id={id} aria-describedby={`${id}-hint`} className={selectClass} {...rest}>
      {options.map((o) => (
        <option key={o.value} value={o.value}>
          {o.label}
        </option>
      ))}
    </select>
  )
}

export function TextControl({ id, ...rest }: { id: string } & React.ComponentProps<'input'>) {
  return <Input id={id} aria-describedby={`${id}-hint`} className="h-12 text-base" {...rest} />
}
