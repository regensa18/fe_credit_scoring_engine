import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { fireEvent, render, screen, within } from '@testing-library/react'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import '@/i18n'
import { engineApi } from '@/lib/api/engine'
import type { Assessment, Dataset, RuleOutcome } from '@/lib/api/types'
import { creditHistoryFor, monthBefore } from '@/lib/creditHistory'
import { useWizard, type MerchantProfile } from '@/store/wizard'
import { ResultStep } from './ResultStep'

const rule = (name: string, passed: boolean): RuleOutcome => ({
  rule: name,
  applicable: true,
  passed,
  points: 0,
  max_points: 10,
  blocks_approval: false,
  explanation: { loan_officer: `${name} petugas`, merchant: '' },
})
const declining: Assessment = {
  merchant_id: 'SYN-x',
  engine: 'rule_based_v1',
  as_of: '2025-12-31',
  score: 55,
  decision: 'manual_review',
  reason: null,
  summary: { loan_officer: 'ringkasan petugas', merchant: '' },
  approval_blocked_by: [],
  rules: [rule('trend_direction', false), rule('recent_activity', true)],
  scoring: { scale_max: 100, eligible_threshold: 80, review_threshold: 50, best_possible: 50 },
}
const held: Assessment = { ...declining, score: null, score_hold: { days_without_sales: 82, since: '2025-10-11' } }
const short: Assessment = { ...declining, score: null, decision: 'not_assessed', reason: 'Kurang.', rules: [] }

/** The result page with a result already known, as when coming back from step 4. */
const open = (preset_id: string | null, assessment: Assessment) => {
  const summary = {
    rows: 1, period_start: '2025-01-01', period_end: '2025-12-31', first_transaction_date: '2025-01-01',
    last_transaction_date: '2025-12-31', active_days: 1, total_days: 1, total_revenue: 1, avg_daily_revenue: 1,
    suggested_as_of: '2025-12-31',
  }
  const wizard = useWizard.getState()
  wizard.chooseDataset({ dataset_id: 'd', merchant_id: 'SYN-x', preset_id, summary } as Dataset)
  wizard.submitProfile({ businessName: 'Toko Uji', scale: 'UMI', location: 'market' } as MerchantProfile)
  wizard.startDecision({ combined: assessment, apps: [] })
  return render(
    <QueryClientProvider client={new QueryClient()}>
      <ResultStep />
    </QueryClientProvider>,
  )
}
const show = (name: string) => fireEvent.click(screen.getByRole('button', { name }))
const row = (question: RegExp) => within(screen.getByRole('row', { name: question }))

describe('creditHistoryFor (FE-028)', () => {
  it('has a story per sample, and no loans for every other merchant', () => {
    expect(creditHistoryFor('declining-photocopy_shop-UMI-4').story).toBe('clean')
    expect(creditHistoryFor('growing-coffee_shop-UME-3').story).toBe('late')
    expect(creditHistoryFor('steady-warung_sembako-UMI-1').story).toBe('none')
    expect(creditHistoryFor(null).story).toBe('none')
  })

  it('counts months back across a year', () => {
    expect(monthBefore('2025-12-31', 0)).toBe('2025-12')
    expect(monthBefore('2025-12-31', 23)).toBe('2024-01')
    expect(monthBefore('2025-03-31', 3)).toBe('2024-12')
  })
})

describe('the conventional view (FE-028)', () => {
  beforeEach(() => useWizard.getState().reset())

  it('opens on the QRIS analysis and swaps the page without asking the engine again', () => {
    const assess = vi.spyOn(engineApi, 'assess')
    open('declining-photocopy_shop-UMI-4', declining)
    expect(screen.getByText('ringkasan petugas')).toBeInTheDocument()
    show('Cara konvensional')
    expect(screen.queryByText('ringkasan petugas')).toBeNull()
    expect(screen.queryByText('Penjelasan untuk')).toBeNull()
    expect(screen.getByText(/Contoh fiktif/)).toBeInTheDocument()
    show('Analisa QRIS')
    expect(screen.getByText('ringkasan petugas')).toBeInTheDocument()
    expect(assess).not.toHaveBeenCalled()
  })

  it('puts a clean loan record next to falling sales', () => {
    open('declining-photocopy_shop-UMI-4', declining)
    show('Cara konvensional')
    const outcome = row(/Hasil untuk usaha ini/)
    expect(outcome.getByText('Kualitas 1: Lancar')).toBeInTheDocument()
    expect(outcome.getByText('Skor 55 dari 100')).toBeInTheDocument()
    expect(row(/arah penjualannya/).getByText('Kurang baik')).toBeInTheDocument()
    expect(row(/arah penjualannya/).getByText('Tidak terlihat')).toBeInTheDocument()
    expect(row(/masih aktif berjualan/).getByText('Baik')).toBeInTheDocument()
    expect(screen.getByText('24 bulan Lancar')).toBeInTheDocument()
  })

  it('shows late payments that QRIS cannot see', () => {
    open('growing-coffee_shop-UME-3', { ...declining, score: 100, decision: 'eligible' })
    show('Cara konvensional')
    expect(screen.getByText('21 bulan Lancar · 3 bulan Dalam Perhatian Khusus')).toBeInTheDocument()
    expect(screen.getByText('45 hari')).toBeInTheDocument()
    expect(row(/dibayar lancar/).getByText('Tidak terlihat')).toBeInTheDocument()
  })

  it('does not call a missing history bad, and shows no loan record', () => {
    open(null, held)
    show('Cara konvensional')
    expect(screen.getAllByText('Data tidak ditemukan')).toHaveLength(2)
    expect(screen.getByText(/bukan berarti buruk/)).toBeInTheDocument()
    expect(screen.queryByText('Catatan pinjaman')).toBeNull()
    expect(screen.getByText('Skor ditahan: tidak ada transaksi 82 hari')).toBeInTheDocument()
  })

  it('works when neither method can say much', () => {
    open(null, short)
    show('Cara konvensional')
    expect(row(/Hasil untuk usaha ini/).getByText('Data Belum Cukup')).toBeInTheDocument()
    expect(row(/masih aktif berjualan/).getByText('Tidak dinilai')).toBeInTheDocument()
  })

  it('leaves the decision on the engine result', () => {
    open('growing-coffee_shop-UME-3', declining)
    show('Cara konvensional')
    show('Lanjut ke keputusan')
    expect(useWizard.getState().step).toBe(4)
    expect(useWizard.getState().results?.combined).toBe(declining)
  })
})
