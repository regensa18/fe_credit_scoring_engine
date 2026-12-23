import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { fireEvent, render, screen, waitFor } from '@testing-library/react'
import { describe, expect, it, vi } from 'vitest'
import '@/i18n'
import type { Catalog, Glossary } from '@/lib/api/types'
import { DEFAULT_FORM } from './buildBody'
import { CustomizePanel } from './CustomizePanel'

const glossary: Glossary = {
  lang: 'id',
  sections: [
    {
      key: 'general',
      title: 'Pengaturan umum',
      description: '',
      fields: [
        {
          path: 'general.days',
          label: 'Lama periode',
          description: '',
          unit: 'hari',
          default: 365,
          default_note: null,
          example: null,
          required: false,
          min: 30,
          min_exclusive: false,
          max: 730,
          max_exclusive: false,
          values: null,
        },
        {
          path: 'advanced.seed',
          label: 'Kode acak',
          description: 'Hasil bisa diulang.',
          unit: null,
          default: null,
          default_note: null,
          example: 42,
          required: false,
          min: null,
          min_exclusive: false,
          max: null,
          max_exclusive: false,
          values: null,
        },
      ],
    },
  ],
}
vi.mock('@/lib/api/generator', () => ({ generatorApi: { glossary: () => Promise.resolve(glossary) } }))

// The shape GET /catalog returns (trimmed to what the form reads).
const catalog = {
  archetypes: ['steady', 'growing', 'declining', 'volatile', 'seasonal', 'event_based'].map((key) => ({
    key,
  })),
  business_types: [
    {
      key: 'warung_sembako',
      label: 'Toko Sembako',
      mcc: '5411',
      typical_archetypes: ['steady', 'declining', 'growing'],
    },
    { key: 'bazaar_vendor', label: 'Pedagang Bazaar', mcc: '5399', typical_archetypes: ['event_based'] },
  ],
  scales: [{ key: 'UMI', base_daily_revenue: 350000, mean_tx_per_day: 12 }],
  location_types: ['residential', 'office_district', 'attraction', 'market'].map((key) => ({ key })),
  shock_recoveries: ['full', 'partial', 'none'],
} as unknown as Catalog

function setup() {
  const onGenerate = vi.fn()
  const utils = render(
    <QueryClientProvider client={new QueryClient()}>
      <CustomizePanel
        catalog={catalog}
        selected
        disabled={false}
        onSelect={() => {}}
        formId="f"
        defaultValues={DEFAULT_FORM}
        onGenerate={onGenerate}
      />
    </QueryClientProvider>,
  )
  const submit = () => fireEvent.submit(utils.container.querySelector('form#f')!)
  return { onGenerate, submit }
}

describe('CustomizePanel', () => {
  it('lists every archetype from the catalog in a dropdown, and explains the chosen one', () => {
    setup()
    const select = screen.getByLabelText('Pola penjualan') as HTMLSelectElement
    expect([...select.options].map((o) => o.textContent)).toEqual([
      'Penjualan stabil',
      'Penjualan naik',
      'Penjualan menurun',
      'Naik-turun tajam',
      'Ramai musiman',
      'Jualan saat ada acara',
    ])
    expect(screen.getByText('Omzet harian konsisten sepanjang tahun.')).toBeInTheDocument()
    fireEvent.change(select, { target: { value: 'volatile' } })
    expect(screen.getByText(/Omzet harian sangat berubah-ubah/)).toBeInTheDocument()
    expect(screen.getByText(/Pola ini jarang untuk Toko Sembako/)).toBeInTheDocument()
  })

  it('explains business type, scale and location choices', () => {
    setup()
    expect(
      screen.getByText('Kode MCC 5411. Pola yang umum: Penjualan stabil, Penjualan menurun, Penjualan naik.'),
    ).toBeInTheDocument()
    expect(screen.getByText(/Sekitar Rp\s?350\.000 per hari, ±12 transaksi per hari\./)).toBeInTheDocument()
    fireEvent.change(screen.getByLabelText('Lokasi usaha'), { target: { value: 'office_district' } })
    expect(screen.getByText('Ramai di hari kerja, sepi di akhir pekan.')).toBeInTheDocument()
  })

  it('event-based hides location and closure, and shows the event settings', () => {
    setup()
    fireEvent.change(screen.getByLabelText('Pola penjualan'), { target: { value: 'event_based' } })
    expect(screen.queryByLabelText('Lokasi usaha')).toBeNull()
    expect(screen.queryByText('Usaha pernah tutup sementara')).toBeNull()
    expect(screen.getByText('Acara / bazar')).toBeInTheDocument()
  })

  it('blocks out-of-range input with a message, and submits the request body when valid', async () => {
    const { onGenerate, submit } = setup()
    // Limits come from GET /glossary: wait until a field labelled by it shows up.
    expect(await screen.findByLabelText('Kode acak')).toHaveAttribute('placeholder', 'Contoh: 42')
    const days = screen.getByLabelText('Lama riwayat (hari)')
    fireEvent.change(days, { target: { value: '5' } })
    submit()
    expect(await screen.findByText('Isi angka antara 30 dan 730.')).toBeInTheDocument()
    expect(onGenerate).not.toHaveBeenCalled()

    fireEvent.change(days, { target: { value: '180' } })
    submit()
    await waitFor(() => expect(onGenerate).toHaveBeenCalledOnce())
    expect(onGenerate.mock.calls[0][0]).toEqual({
      general: {
        archetype: 'steady',
        business_type: 'warung_sembako',
        scale: 'UMI',
        location_type: 'residential',
        days: 180,
        start_date: '2025-01-01',
        shock: null,
      },
    })
  })
})
