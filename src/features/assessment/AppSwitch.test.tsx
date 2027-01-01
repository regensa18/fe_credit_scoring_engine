import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { fireEvent, render, screen, within } from '@testing-library/react'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import '@/i18n'
import { engineApi } from '@/lib/api/engine'
import { generatorApi } from '@/lib/api/generator'
import type { Assessment, Dataset, DatasetSummary, Decision } from '@/lib/api/types'
import { salesMoved } from '@/lib/apps'
import { useWizard } from '@/store/wizard'
import { ResultStep } from './ResultStep'

const result = (score: number, decision: Decision, change: number, files: string[]): Assessment => ({
  merchant_id: 'SYN-two',
  engine: 'rule_based_v1',
  as_of: '2025-12-31',
  score,
  decision,
  reason: null,
  summary: { loan_officer: `ringkasan ${files.join('+')}`, merchant: '' },
  approval_blocked_by: [],
  rules: [],
  scoring: { scale_max: 100, eligible_threshold: 80, review_threshold: 50, best_possible: 50 },
  revenue_facts: {
    period_days: 365,
    avg_month: 1,
    last_30_days: 1,
    avg_month_last_90_days: 1,
    avg_month_first_90_days: 1,
    change_first_to_last_90_days: change,
  },
  sources: files.map((name) => ({ name, transactions: 1, first_date: '2025-01-01', last_date: '2025-12-31' })),
})

const summary = (avg_daily_revenue: number, last = '2025-12-31') =>
  ({
    rows: 10,
    period_start: '2025-01-01',
    period_end: '2025-12-31',
    first_transaction_date: '2025-01-01',
    last_transaction_date: last,
    active_days: 365,
    total_days: 365,
    total_revenue: 1,
    avg_daily_revenue,
    suggested_as_of: '2025-12-31',
  }) as DatasetSummary

const dataset = {
  dataset_id: 'd2',
  merchant_id: 'SYN-two',
  summary: summary(900_000),
  apps: [
    { key: 'A', name: 'App A', summary: summary(400_000, '2025-12-30') },
    { key: 'B', name: 'App B', summary: summary(500_000) },
  ],
} as Dataset

/** An engine that answers like the real one: A fails, B is in between, together they are healthy. */
const assess = vi.fn(async ({ files }: Parameters<typeof engineApi.assess>[0]) => {
  const names = files.map((f) => f.filename)
  if (names.length === 2) return result(100, 'eligible', 0.001, names)
  return names[0] === 'App A.csv' ? result(15, 'not_eligible', -0.44, names) : result(60, 'manual_review', 0.93, names)
})

const open = async () => {
  useWizard.getState().chooseDataset(dataset)
  useWizard.getState().submitProfile({
    businessName: 'Toko Uji',
    ownerName: '',
    businessType: 'Toko',
    scale: 'UKE',
    location: 'market',
    city: '',
    yearsOperated: 3,
  })
  render(
    <QueryClientProvider client={new QueryClient()}>
      <ResultStep />
    </QueryClientProvider>,
  )
  await screen.findByText('Usaha ini menerima QRIS lewat 2 aplikasi', undefined, { timeout: 4000 })
}
const box = (name: RegExp) => screen.getByRole('button', { name })

describe('a merchant with two payment apps (FE-026)', () => {
  beforeEach(() => {
    // Ten times faster: the loading screen stays up for over 2 seconds (MIN_LOADING_MS).
    vi.useFakeTimers({ shouldAdvanceTime: true, advanceTimeDelta: 200 })
    useWizard.getState().reset()
    vi.spyOn(generatorApi, 'csvBlob').mockResolvedValue(new Blob(['x']))
    vi.spyOn(engineApi, 'assess').mockImplementation(assess)
  })
  afterEach(() => {
    vi.useRealTimers()
    vi.restoreAllMocks()
    assess.mockClear()
  })

  it('opens on the combined result, and shows all three side by side', async () => {
    await open()
    expect(box(/Gabungan/)).toHaveAttribute('aria-pressed', 'true')
    expect(within(box(/App A/)).getByText('15')).toBeInTheDocument()
    expect(within(box(/App B/)).getByText('60')).toBeInTheDocument()
    expect(within(box(/Gabungan/)).getByText('100')).toBeInTheDocument()
    expect(within(box(/App A/)).getByText(/30 Desember 2025/)).toBeInTheDocument()
    expect(screen.getByText('Penjualan berpindah dari App A ke App B. Total penjualan tetap stabil.')).toBeInTheDocument()
    expect(screen.getByText('ringkasan App A.csv+App B.csv')).toBeInTheDocument()
  })

  it('shows the whole page for the chosen app, with its own figures, without asking the engine again', async () => {
    await open()
    fireEvent.click(box(/App A/))
    expect(screen.getByText('ringkasan App A.csv')).toBeInTheDocument()
    expect(screen.getByText(/Rp\s*400\.000/)).toBeInTheDocument()
    expect(screen.queryByText(/Rp\s*900\.000/)).toBeNull()
    expect(screen.getByText(/data App A saja/)).toBeInTheDocument()
    expect(assess).toHaveBeenCalledTimes(3)
  })

  it('decides on the combined result, even from one app', async () => {
    await open()
    fireEvent.click(box(/App A/))
    fireEvent.click(screen.getByRole('button', { name: /Lanjut ke keputusan/ }))
    expect(useWizard.getState().results?.combined.score).toBe(100)
  })

  it('gives an older engine the whole history, because it reads only one file', async () => {
    assess.mockImplementation(async ({ files }) => {
      const names = files.map((f) => f.filename)
      const whole = names[0] === 'SYN-two.csv'
      return { ...result(whole ? 99 : 15, whole ? 'eligible' : 'not_eligible', 0, names), sources: undefined }
    })
    await open()
    expect(within(box(/Gabungan/)).getByText('99')).toBeInTheDocument()
  })
})

describe('salesMoved', () => {
  const app = (key: string, change: number) => ({
    app: { key, name: `App ${key}`, summary: summary(1) },
    assessment: result(50, 'manual_review', change, [key]),
  })
  const total = (change: number) => result(50, 'manual_review', change, [])

  it('needs one app down, one up, and a steady total', () => {
    expect(salesMoved({ combined: total(0), apps: [app('A', -0.4), app('B', 0.9)] })).toEqual({ from: 'App A', to: 'App B' })
    expect(salesMoved({ combined: total(-0.3), apps: [app('A', -0.6), app('B', 0.2)] })).toBeNull()
    expect(salesMoved({ combined: total(0), apps: [app('A', 0), app('B', 0)] })).toBeNull()
  })
})
