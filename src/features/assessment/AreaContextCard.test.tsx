import { fireEvent, render, screen, within } from '@testing-library/react'
import { beforeEach, describe, expect, it } from 'vitest'
import '@/i18n'
import { DecisionStep } from '@/features/decision/DecisionStep'
import type { Assessment, Dataset } from '@/lib/api/types'
import { areaComparisons } from '@/lib/areaContext'
import { useWizard, type MerchantProfile } from '@/store/wizard'
import { AreaContextCard } from './AreaContextCard'

const PRESET = 'declining-photocopy_shop-UMI-4'
const shop = (change: number | null) =>
  ({
    merchant_id: 'SYN-x',
    engine: 'rule_based_v1',
    as_of: '2025-12-31',
    score: 55,
    decision: 'manual_review',
    reason: null,
    approval_blocked_by: [],
    rules: [],
    scoring: { scale_max: 100, eligible_threshold: 80, review_threshold: 50, best_possible: 15 },
    revenue_facts: { change_first_to_last_90_days: change },
  }) as unknown as Assessment
const assessment = shop(-0.49)
const dataset = {
  preset_id: PRESET,
  summary: { rows: 10, period_start: '2025-01-01', period_end: '2025-12-31' },
} as Dataset
const profile = { businessName: 'Toko', ownerName: '', businessType: 'Toko', scale: 'UMI', location: 'market', city: '', yearsOperated: 3 }

function Card() {
  const { area, chooseArea } = useWizard()
  return <AreaContextCard areas={areaComparisons(PRESET, assessment)} value={area} onChange={chooseArea} />
}
const ask = { A: /akan ramai lagi/, B: /Apa yang berubah di toko ini/ }

describe('areaComparisons (FE-027)', () => {
  it('reads the same fall differently in each area', () => {
    const [a, b] = areaComparisons(PRESET, assessment)
    expect([a.reading, b.reading]).toEqual(['withArea', 'ownDecline'])
    expect(a.shopChange).toBe(b.shopChange)
  })

  it('allows a fall of up to 10 points more than the area', () => {
    const areaChange = areaComparisons(PRESET, assessment)[0].areaChange
    expect(areaComparisons(PRESET, shop(areaChange - 0.09))[0].reading).toBe('withArea')
    expect(areaComparisons(PRESET, shop(areaChange - 0.11))[0].reading).toBe('ownDecline')
  })

  it('is only there for the sample merchant, and only when sales fell', () => {
    expect(areaComparisons(null, assessment)).toEqual([])
    expect(areaComparisons('steady-warung_sembako-UMI-1', assessment)).toEqual([])
    expect(areaComparisons(PRESET, shop(0.01))).toEqual([])
    expect(areaComparisons(PRESET, shop(null))).toEqual([])
  })
})

describe('area context in the wizard (FE-027)', () => {
  beforeEach(() => {
    useWizard.getState().reset()
    useWizard.getState().chooseDataset(dataset)
    useWizard.getState().submitProfile(profile as MerchantProfile)
  })

  it('shows both areas, marked as fictional, and says the score does not change', () => {
    render(<Card />)
    const a = within(screen.getByRole('region', { name: /Daerah A/ }))
    const b = within(screen.getByRole('region', { name: /Daerah B/ }))
    expect(a.getByText('Penurunan sejalan dengan daerahnya.')).toBeInTheDocument()
    expect(b.getByText('Penurunan khusus di usaha ini.')).toBeInTheDocument()
    expect(b.getByText('Stabil')).toBeInTheDocument()
    expect(a.getByText('Turun 49%')).toBeInTheDocument()
    expect(screen.getByText(/fiktif/)).toBeInTheDocument()
    expect(screen.getByText(/Konteks tidak mengubah skor/)).toBeInTheDocument()
  })

  it('takes a question along only when an area is chosen, and can be undone', () => {
    const { unmount } = render(<Card />)
    const button = screen.getByRole('button', { name: /Daerah A/ })
    fireEvent.click(button)
    expect(useWizard.getState().area).toBe('A')
    fireEvent.click(button)
    expect(useWizard.getState().area).toBeNull()
    unmount()
    useWizard.getState().startDecision({ combined: assessment, apps: [] })
    render(<DecisionStep />)
    expect(screen.queryByText('Konteks daerah')).toBeNull()
  })

  const decide = (area: string) => {
    useWizard.getState().chooseArea(area)
    useWizard.getState().startDecision({ combined: assessment, apps: [] })
    return render(<DecisionStep />)
  }

  it('prints the chosen area and its finding, with the score unchanged', async () => {
    decide('B')
    expect(screen.getByText(ask.B)).toBeInTheDocument()
    fireEvent.click(screen.getByRole('radio', { name: 'Penjelasan wajar' }))
    fireEvent.click(screen.getByRole('radio', { name: 'Tunda, minta data tambahan' }))
    fireEvent.click(screen.getByRole('radio', { name: 'Perlu survei ulang' }))
    fireEvent.change(screen.getByLabelText(/Nama petugas/), { target: { value: 'P' } })
    fireEvent.click(screen.getByRole('button', { name: 'Simpan dan buat jejak' }))
    const trail = within(await screen.findByRole('article'))
    expect(trail.getByText('55 dari 100')).toBeInTheDocument()
    expect(trail.getByText(/Penurunan khusus di usaha ini/)).toBeInTheDocument()
    expect(trail.getByText(/fiktif/)).toBeInTheDocument()
    expect(trail.getByText(ask.B)).toBeInTheDocument()
    expect(trail.getByText('Penjelasan wajar')).toBeInTheDocument()
  })

  it('counts an unchecked area question as a risk to explain', () => {
    decide('A')
    fireEvent.click(screen.getByRole('radio', { name: 'Teruskan ke komite' }))
    expect(screen.getByText('Belum dicek saat survei: Konteks daerah')).toBeInTheDocument()
  })

  it('drops the saved decision when the area changes, and does not reuse the old answer', () => {
    const { unmount } = decide('A')
    unmount()
    useWizard.getState().recordDecision({
      findings: { on_site: { status: 'ok', note: '' }, area_A: { status: 'ok', note: 'catatan lama' } },
      decision: 'postpone',
      reason: 'resurvey',
      explanation: '',
      officerName: 'Petugas Uji',
    })
    decide('B')
    expect(useWizard.getState().decisionRecord).toBeNull()
    expect(screen.getByDisplayValue('Petugas Uji')).toBeInTheDocument()
    expect(screen.queryByDisplayValue('catatan lama')).toBeNull()
  })

  it('forgets the area with a new dataset', () => {
    useWizard.getState().chooseArea('A')
    useWizard.getState().chooseDataset(dataset)
    expect(useWizard.getState().area).toBeNull()
  })
})
