import { render, screen, within } from '@testing-library/react'
import { afterEach, describe, expect, it } from 'vitest'
import i18n from '@/i18n'
import type { Assessment } from '@/lib/api/types'
import { NextSteps } from './NextSteps'
import { RuleCard } from './RuleCard'
import { ScoreGauge } from './ScoreGauge'
import { ScoreHeldCard } from './ScoreHeldCard'
import { ScoreWaterfall } from './ScoreWaterfall'
import { SummaryPanel } from './SummaryPanel'
import { VerdictBanner } from './VerdictBanner'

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

// The same stall as the engine answers since TD-021: sales stopped, so the score is held.
const held: Assessment = {
  ...blocked,
  score: null,
  score_hold: { days_without_sales: 82, since: '2025-10-11' },
  rules: blocked.rules.map((r) => {
    if (r.rule === 'trend_direction') return { ...r, applicable: false, points: 0, max_points: 0 }
    if (r.rule === 'structural_irregularity_handling') return { ...r, passed: false, points: -15 }
    return r
  }),
}

describe('held score (FE-022)', () => {
  it('shows the days without sales instead of a gauge and a waterfall', () => {
    const { container } = render(
      <>
        <ScoreGauge assessment={held} />
        <ScoreWaterfall assessment={held} />
      </>,
    )
    expect(container).toBeEmptyDOMElement()
    render(<ScoreHeldCard hold={held.score_hold!} />)
    expect(screen.getByText('Skor ditahan: tidak ada transaksi 82 hari')).toBeInTheDocument()
  })

  it('asks why there are no sales since the date, not about many empty days', () => {
    render(<NextSteps assessment={held} />)
    expect(screen.getByText('Kenapa tidak ada penjualan sejak 11 Oktober?')).toBeInTheDocument()
    expect(screen.queryByText(/banyak hari tanpa penjualan/)).toBeNull()
  })

  it('names the year when the assessment is in a later year', () => {
    render(<NextSteps assessment={{ ...held, as_of: '2026-01-05' }} />)
    expect(screen.getByText('Kenapa tidak ada penjualan sejak 11 Oktober 2025?')).toBeInTheDocument()
  })

  it('keeps the general question when the engine sends no score_hold', () => {
    render(<NextSteps assessment={{ ...held, score: 70, score_hold: undefined }} />)
    expect(screen.getByText(/banyak hari tanpa penjualan/)).toBeInTheDocument()
  })

  it('rule cards do not claim to move a score that does not exist', () => {
    render(held.rules.map((r) => <RuleCard key={r.rule} rule={r} scoreHeld />))
    expect(screen.getAllByText('Skor ditahan, tidak dihitung')).toHaveLength(2)
    expect(screen.queryByText(/Menaikkan skor|Menurunkan skor/)).toBeNull()
  })
})

describe('engine texts in English (FE-023)', () => {
  afterEach(async () => {
    await i18n.changeLanguage('id')
  })

  const rule = { ...blocked.rules[4], explanation_en: { loan_officer: 'e-officer-en', merchant: 'e-merchant-en' } }

  it('follows the page language for both readers', async () => {
    await i18n.changeLanguage('en')
    const { rerender } = render(<RuleCard rule={rule} />)
    expect(screen.getByText('e-officer-en')).toHaveAttribute('lang', 'en')
    rerender(<RuleCard rule={rule} audience="merchant" />)
    expect(screen.getByText('e-merchant-en')).toBeInTheDocument()
  })

  it('stays Indonesian in Indonesian mode', () => {
    render(<RuleCard rule={rule} />)
    expect(screen.getByText('e-officer')).toHaveAttribute('lang', 'id')
  })

  it('translates the summary and the not-assessed reason', async () => {
    await i18n.changeLanguage('en')
    const a: Assessment = {
      ...blocked,
      decision: 'not_assessed',
      reason: 'alasan',
      reason_en: 'the reason',
      summary_en: { loan_officer: 'officer-en', merchant: 'merchant-en' },
    }
    render(
      <>
        <VerdictBanner assessment={a} businessName="x" />
        <SummaryPanel assessment={a} audience="merchant" />
      </>,
    )
    expect(screen.getByText('the reason')).toBeInTheDocument()
    expect(screen.getByText('merchant-en')).toBeInTheDocument()
  })

  it('falls back to Indonesian when an older engine sends no English', async () => {
    await i18n.changeLanguage('en')
    render(<RuleCard rule={blocked.rules[4]} />)
    expect(screen.getByText('e-officer')).toHaveAttribute('lang', 'id')
  })
})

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
