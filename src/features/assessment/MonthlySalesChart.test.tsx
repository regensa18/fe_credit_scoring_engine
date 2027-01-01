import { render, screen } from '@testing-library/react'
import { afterEach, describe, expect, it } from 'vitest'
import i18n from '@/i18n'
import type { MonthlyRevenue } from '@/lib/api/types'
import { MonthlySalesChart } from './MonthlySalesChart'

const month = (m: string, revenue: number, days_covered = 30, days_in_month = 30): MonthlyRevenue => ({
  month: m,
  revenue,
  days_covered,
  days_in_month,
})

// A shop that stops on 10 October; September is the tallest column.
const closed = [month('2025-09', 10_500_000), month('2025-10', 3_400_000), month('2025-11', 0), month('2025-12', 0)]

describe('MonthlySalesChart (FE-024)', () => {
  afterEach(() => i18n.changeLanguage('id'))

  it('labels each column and names the months without sales', () => {
    const { container } = render(<MonthlySalesChart months={closed} />)
    expect(container.querySelector('[data-month="2025-09"]')).toHaveTextContent('10,5')
    expect(screen.getByText('Tidak ada penjualan: November 2025, Desember 2025')).toBeInTheDocument()
    expect(screen.queryByText(/Belum sebulan penuh/)).toBeNull()
  })

  it('marks a month the data covers only partly', () => {
    render(<MonthlySalesChart months={[month('2025-09', 5_000_000), month('2025-10', 1_000_000, 8, 31)]} />)
    expect(screen.getByText(/Belum sebulan penuh.*Oktober 2025/)).toBeInTheDocument()
  })

  it('has every amount in a table', () => {
    render(<MonthlySalesChart months={closed} />)
    expect(screen.getAllByRole('row', { hidden: true })).toHaveLength(closed.length + 1)
  })

  it('follows the page language', async () => {
    await i18n.changeLanguage('en')
    render(<MonthlySalesChart months={closed} />)
    expect(screen.getByText('No sales: November 2025, December 2025')).toBeInTheDocument()
  })

  it('shows nothing without months or sales', () => {
    expect(render(<MonthlySalesChart months={[]} />).container).toBeEmptyDOMElement()
  })
})
