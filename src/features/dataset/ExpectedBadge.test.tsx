import { render, screen } from '@testing-library/react'
import { describe, expect, it } from 'vitest'
import '@/i18n'
import type { ExpectedDecision } from '@/lib/api/types'
import { ExpectedBadge } from './ExpectedBadge'

describe('ExpectedBadge', () => {
  it.each<[ExpectedDecision, string, string]>([
    ['eligible', 'Perkiraan: layak', 'border-green-600'],
    ['manual_review', 'Perkiraan: perlu dicek', 'border-amber-500'],
    ['not_eligible', 'Perkiraan: belum layak', 'border-red-600'],
    ['not_assessed', 'Perkiraan: data belum cukup', 'border-slate-400'],
    ['unknown', 'Perkiraan: belum diketahui', 'border-slate-400'],
  ])('shows %s with the verdict colour and an icon', (value, text, border) => {
    render(<ExpectedBadge value={value} />)
    const badge = screen.getByText(text)
    expect(badge.className).toContain(border)
    expect(badge.querySelector('svg')).not.toBeNull()
  })

  it('shows unknown for a value it does not recognise (an older generator)', () => {
    render(<ExpectedBadge value={undefined} />)
    expect(screen.getByText('Perkiraan: belum diketahui')).toBeTruthy()
  })
})
