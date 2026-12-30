import { render, screen, within } from '@testing-library/react'
import { describe, expect, it } from 'vitest'
import '@/i18n'
import type { Assessment } from '@/lib/api/types'
import { NextSteps } from './NextSteps'
import { RuleCard } from './RuleCard'
import { ScoreGauge } from './ScoreGauge'
import { ScoreWaterfall } from './ScoreWaterfall'
import { SummaryPanel } from './SummaryPanel'

// The engine response (before TD-020) for the seasonal fried-chicken stall that never reopened:
// a perfect score, held back to manual review by the required "still trading" check. The engine
// now scores it 70, but the page must still handle a high score held back by a blocker (FE-021).
const blocked: Assessment = {
  merchant_id: 'SYN-seasonal-fried_chicken_stall-UMI-3',
  engine: 'rule_based_v1',
  as_of: '2025-12-31',
  score: 100,
  decision: 'manual_review',
  reason: null,
  summary: { loan_officer: 'officer summary', merchant: 'merchant summary' },
  approval_blocked_by: ['recent_activity'],
  rules: [
    {
      rule: 'revenue_stability',
      applicable: true,
      passed: true,
      points: 20,
      max_points: 20,
      blocks_approval: false,
      explanation: { loan_officer: 'a-officer', merchant: 'a-merchant' },
    },
    {
      rule: 'trend_direction',
      applicable: true,
      passed: true,
      points: 15,
      max_points: 15,
      blocks_approval: false,
      explanation: { loan_officer: 'b-officer', merchant: 'b-merchant' },
    },
    {
      rule: 'shock_recovery',
      applicable: false,
      passed: true,
      points: 0,
      max_points: 0,
      blocks_approval: false,
      explanation: { loan_officer: 'c-officer', merchant: 'c-merchant' },
    },
    {
      rule: 'structural_irregularity_handling',
      applicable: true,
      passed: true,
      points: 15,
      max_points: 15,
      blocks_approval: false,
      explanation: { loan_officer: 'd-officer', merchant: 'd-merchant' },
    },
    {
      rule: 'recent_activity',
      applicable: true,
      passed: false,
      points: 0,
      max_points: 0,
      blocks_approval: true,
      explanation: { loan_officer: 'e-officer', merchant: 'e-merchant' },
    },
  ],
  scoring: { scale_max: 100, eligible_threshold: 80, review_threshold: 50, best_possible: 50 },
}

describe('result components (Bahasa Indonesia)', () => {
  it('gauge: a top score held back by a blocker highlights the decision, not "Layak"', () => {
    render(<ScoreGauge assessment={blocked} />)
    expect(screen.getByRole('img', { name: 'Skor 100 dari 100, masuk zona Perlu Dicek' })).toBeInTheDocument()
    const current = screen.getByRole('listitem', { current: true })
    expect(within(current).getByText('Perlu Dicek')).toBeInTheDocument()
    expect(screen.getByText(/Syarat wajib belum terpenuhi: Masih aktif berjualan/)).toBeInTheDocument()
    expect(screen.queryByText(/persetujuan/i)).toBeNull()
  })

  it('waterfall: each row lands on a running total, and the last one equals the score', () => {
    render(<ScoreWaterfall assessment={blocked} />)
    expect(screen.getByText('naik ke 70')).toBeInTheDocument()
    expect(screen.getByText('naik ke 85')).toBeInTheDocument()
    expect(screen.getByText('naik ke 100')).toBeInTheDocument()
    expect(
      screen.getByText(/Tidak dihitung dalam skor: Pulih setelah tutup, Masih aktif berjualan/),
    ).toBeInTheDocument()
  })

  it('next steps: the blocker becomes a survey question', () => {
    render(<NextSteps assessment={blocked} />)
    expect(
      screen.getByText('Pastikan usaha masih buka: kunjungi lokasi atau hubungi pemilik.'),
    ).toBeInTheDocument()
  })

  it('rule card: a required check shows its badge and effect in words', () => {
    render(<RuleCard rule={blocked.rules[4]} />)
    const card = screen.getByText('Masih aktif berjualan').closest('[data-slot=card]') as HTMLElement
    expect(within(card).getByText('Kurang baik')).toBeInTheDocument()
    expect(within(card).getByText('Syarat wajib')).toBeInTheDocument()
    expect(within(card).getByText('5C: Kondisi usaha (Condition)')).toBeInTheDocument()
  })

  it('rule card: shows the loan officer text by default and the merchant text when asked', () => {
    const { rerender } = render(<RuleCard rule={blocked.rules[4]} />)
    expect(screen.getByText('e-officer')).toBeInTheDocument()
    rerender(<RuleCard rule={blocked.rules[4]} audience="merchant" />)
    expect(screen.getByText('e-merchant')).toBeInTheDocument()
    expect(screen.queryByText('e-officer')).not.toBeInTheDocument()
  })

  it('summary: shows the chosen reader text, with a hint for the merchant view', () => {
    const { rerender } = render(<SummaryPanel assessment={blocked} audience="loan_officer" />)
    expect(screen.getByText('officer summary')).toBeInTheDocument()
    rerender(<SummaryPanel assessment={blocked} audience="merchant" />)
    expect(screen.getByText('merchant summary')).toBeInTheDocument()
    expect(screen.getByText(/Bahasa sederhana/)).toBeInTheDocument()
  })
})
