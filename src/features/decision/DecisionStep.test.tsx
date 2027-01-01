import { fireEvent, render, screen, waitFor, within } from '@testing-library/react'
import { afterEach, beforeEach, describe, expect, it } from 'vitest'
import i18n from '@/i18n'
import type { Assessment, Dataset, RuleOutcome } from '@/lib/api/types'
import { useWizard, type MerchantProfile } from '@/store/wizard'
import { DecisionStep } from './DecisionStep'

const rule = (name: string, passed: boolean, points: number): RuleOutcome => ({
  rule: name,
  applicable: true,
  passed,
  points,
  max_points: 15,
  blocks_approval: false,
  explanation: { loan_officer: `${name} petugas`, merchant: `${name} pemilik` },
  explanation_en: { loan_officer: `${name} officer`, merchant: `${name} owner` },
})

const healthy: Assessment = {
  merchant_id: 'SYN-test',
  engine: 'rule_based_v1',
  as_of: '2025-12-31',
  score: 100,
  decision: 'eligible',
  reason: null,
  summary: { loan_officer: '', merchant: '' },
  approval_blocked_by: [],
  rules: [rule('trend_direction', true, 15)],
  scoring: { scale_max: 100, eligible_threshold: 80, review_threshold: 50, best_possible: 15 },
}
const declining: Assessment = { ...healthy, score: 55, decision: 'manual_review', rules: [rule('trend_direction', false, -30)] }
const held: Assessment = {
  ...healthy,
  score: null,
  decision: 'manual_review',
  score_hold: { days_without_sales: 82, since: '2025-10-11' },
  rules: [rule('structural_irregularity_handling', false, -15)],
}
const short: Assessment = { ...healthy, score: null, decision: 'not_assessed', reason: 'Riwayat kurang.', rules: [] }

const dataset = {
  dataset_id: 'd1',
  summary: { rows: 4457, period_start: '2025-01-01', period_end: '2025-12-31' },
} as Dataset
const profile: MerchantProfile = {
  businessName: 'Toko Uji',
  ownerName: 'Pemilik Uji',
  businessType: 'Toko',
  scale: 'UMI',
  location: 'market',
  city: 'Sleman',
  yearsOperated: 3,
}

const open = (a: Assessment) => {
  useWizard.getState().chooseDataset(dataset)
  useWizard.getState().submitProfile(profile)
  useWizard.getState().startDecision({ combined: a, apps: [] })
  render(<DecisionStep />)
}
const choose = (name: string) => fireEvent.click(screen.getByRole('radio', { name }))
const write = (label: RegExp, value: string) => fireEvent.change(screen.getByLabelText(label), { target: { value } })
const save = () => fireEvent.click(screen.getByRole('button', { name: 'Simpan dan buat jejak' }))

beforeEach(() => useWizard.getState().reset())
afterEach(() => i18n.changeLanguage('id'))

describe('decision form (FE-025)', () => {
  it('shows every missing field at once', async () => {
    open(declining)
    save()
    expect(await screen.findByText('Pilih salah satu rekomendasi')).toBeInTheDocument()
    expect(screen.getByText('Wajib diisi')).toBeInTheDocument()
    expect(useWizard.getState().decisionRecord).toBeNull()
  })

  it('needs an explanation to send a risky merchant on, and prints it', async () => {
    open(declining)
    choose('Ya')
    choose('Penjelasan wajar')
    choose('Teruskan ke komite')
    choose('Risiko sudah dijelaskan saat survei')
    write(/Nama petugas/, 'Petugas Uji')
    expect(screen.getByText('Pemeriksaan kurang baik: Arah penjualan')).toBeInTheDocument()
    save()
    expect(await screen.findByText('Jelaskan alasannya, minimal 20 huruf')).toBeInTheDocument()
    write(/Kenapa tetap diteruskan/, 'Kampus pindah, toko sudah ikut pindah bulan lalu.')
    save()
    const trail = within(await screen.findByRole('article'))
    expect(trail.getByText('55 dari 100')).toBeInTheDocument()
    expect(trail.getByText('Kampus pindah, toko sudah ikut pindah bulan lalu.')).toBeInTheDocument()
    expect(trail.getByText('Pemeriksaan kurang baik: Arah penjualan')).toBeInTheDocument()
    expect(trail.getByText('Petugas Uji')).toBeInTheDocument()
    expect(trail.getByText(/bukan keputusan kredit akhir/)).toBeInTheDocument()
  })

  it('does not ask for an explanation without a risk, or when not going ahead', async () => {
    open(healthy)
    choose('Ya')
    choose('Teruskan ke komite')
    expect(screen.queryByLabelText(/wajib diisi/)).toBeNull()
    choose('Penjualan sehat')
    write(/Nama petugas/, 'Petugas Uji')
    save()
    expect(await screen.findByRole('article')).toBeInTheDocument()
  })

  it('lets the officer postpone a risky merchant with a standard reason only', async () => {
    open(declining)
    choose('Tunda, minta data tambahan')
    choose('Perlu survei ulang')
    write(/Nama petugas/, 'Petugas Uji')
    save()
    const trail = within(await screen.findByRole('article'))
    expect(trail.getByText('Tunda, minta data tambahan')).toBeInTheDocument()
    expect(trail.queryByText(/walaupun ada risiko/)).toBeNull()
  })

  it('clears the reason when the decision changes', async () => {
    open(declining)
    choose('Tunda, minta data tambahan')
    choose('Perlu survei ulang')
    choose('Tidak dilanjutkan')
    write(/Nama petugas/, 'Petugas Uji')
    save()
    expect(await screen.findByText('Pilih salah satu alasan')).toBeInTheDocument()
  })

  it('asks the dated question of a stopped business', () => {
    open(held)
    expect(screen.getByText('Kenapa tidak ada penjualan sejak 11 Oktober?')).toBeInTheDocument()
  })
})

describe('decision trail (FE-025)', () => {
  const record = (a: Assessment) => {
    useWizard.getState().chooseDataset(dataset)
    useWizard.getState().submitProfile(profile)
    useWizard.getState().startDecision({ combined: a, apps: [] })
    const findings = { on_site: { status: 'unchecked' as const, note: '' } } as Record<string, { status: 'unchecked'; note: string }>
    for (const r of a.rules) findings[r.rule] = { status: 'unchecked', note: '' }
    useWizard.getState().recordDecision({ findings, decision: 'postpone', reason: 'resurvey', explanation: '', officerName: 'P' })
    return render(<DecisionStep />)
  }

  it('says why there is no score', () => {
    record(held)
    expect(screen.getByText('Skor ditahan: tidak ada transaksi 82 hari')).toBeInTheDocument()
  })

  it('works for a merchant that was not assessed', () => {
    record(short)
    expect(screen.getByText('Data Belum Cukup')).toBeInTheDocument()
    expect(screen.getByText('Tidak ada skor')).toBeInTheDocument()
    expect(screen.getByText('Riwayat kurang.')).toBeInTheDocument()
  })

  it('lists the payment apps it is based on (FE-026)', () => {
    record({
      ...declining,
      sources: [
        { name: 'App A.csv', transactions: 5451, first_date: '2025-01-01', last_date: '2025-12-31' },
        { name: 'App B.csv', transactions: 4811, first_date: '2025-01-01', last_date: '2025-12-31' },
      ],
    })
    expect(screen.getByText('App A (5.451 transaksi), App B (4.811 transaksi)')).toBeInTheDocument()
  })

  it('follows the page language', async () => {
    await i18n.changeLanguage('en')
    record(declining)
    expect(screen.getByText('trend_direction officer')).toBeInTheDocument()
    expect(screen.getByText('Needs another survey')).toBeInTheDocument()
  })

  it('names the PDF after the trail and restores the page title', () => {
    document.title = 'Analisa'
    const { unmount } = record(declining)
    expect(document.title).toMatch(/^Jejak Keputusan JK-/)
    unmount()
    expect(document.title).toBe('Analisa')
  })

  it('goes back to the filled-in form, and a second save gets its own number', async () => {
    record(declining)
    const first = useWizard.getState().decisionRecord!.number
    fireEvent.click(screen.getByRole('button', { name: 'Ubah keputusan' }))
    expect(screen.getByRole('radio', { name: 'Perlu survei ulang' })).toBeChecked()
    save()
    await waitFor(() => expect(useWizard.getState().decisionRecord).not.toBeNull())
    expect(useWizard.getState().decisionRecord!.number).not.toBe(first)
  })

  it('is dropped with a new dataset or a changed profile, and kept when nothing changed', () => {
    record(declining)
    useWizard.getState().submitProfile({ ...profile })
    expect(useWizard.getState().results?.combined).toBe(declining)
    useWizard.getState().submitProfile({ ...profile, city: 'Bantul' })
    expect(useWizard.getState()).toMatchObject({ results: null, decisionDraft: null, decisionRecord: null })
    useWizard.getState().startDecision({ combined: declining, apps: [] })
    useWizard.getState().chooseDataset(dataset)
    expect(useWizard.getState().results).toBeNull()
  })
})
