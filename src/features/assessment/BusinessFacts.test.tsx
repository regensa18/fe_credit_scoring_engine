import { render, screen } from '@testing-library/react'
import { describe, expect, it } from 'vitest'
import '@/i18n'
import type { Dataset, RevenueFacts } from '@/lib/api/types'
import { BusinessFacts } from './BusinessFacts'

const dataset = {
  summary: {
    rows: 4457,
    period_start: '2025-01-01',
    period_end: '2025-12-31',
    first_transaction_date: '2025-01-01',
    last_transaction_date: '2025-12-31',
    active_days: 365,
    total_days: 365,
    total_revenue: 84_832_446,
    avg_daily_revenue: 232_418,
    suggested_as_of: '2025-12-31',
  },
} as Dataset

// The engine's figures for the declining photocopy shop (as_of 2025-12-31).
const declining: RevenueFacts = {
  period_days: 365,
  avg_month: 6_972_530,
  last_30_days: 4_448_049,
  avg_month_last_90_days: 4_791_860,
  avg_month_first_90_days: 9_393_253,
  change_first_to_last_90_days: -0.4899,
}

describe('BusinessFacts (Bahasa Indonesia)', () => {
  it('leads with recent sales and shows the fall the average hides (FE-021)', () => {
    render(<BusinessFacts dataset={dataset} facts={declining} />)
    expect(screen.getByText('Omzet 30 hari terakhir')).toBeInTheDocument()
    expect(screen.getByText(/4\.448\.049/)).toBeInTheDocument()
    expect(screen.getByText('3 bulan terakhir turun 49% dibanding 3 bulan pertama')).toBeInTheDocument()
    expect(screen.getByText(/pakai omzet terbaru/)).toBeInTheDocument()
  })

  it('falls back to the whole-period average without revenue_facts (older engine)', () => {
    render(<BusinessFacts dataset={dataset} facts={undefined} />)
    expect(screen.getByText('Rata-rata omzet per bulan, seluruh periode')).toBeInTheDocument()
    expect(screen.queryByText('Omzet 30 hari terakhir')).toBeNull()
  })
})
