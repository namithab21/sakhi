import React from 'react'
import { render, screen } from '@testing-library/react'
import { describe, it, expect, vi } from 'vitest'

// Mock Recharts ResponsiveContainer for jsdom
vi.mock('recharts', async () => {
  const actual = await vi.importActual('recharts')
  return {
    ...actual,
    ResponsiveContainer: ({ children }) => <div data-testid="responsive-container">{children}</div>,
  }
})

// Mock hooks
vi.mock('../../hooks/useApi', () => ({
  useDashboard: () => ({
    data: {
      total_revenue: 0,
      total_expenses: 0,
      cash_received: 0,
      outstanding_receivables: 0,
      estimated_profit: 0,
      profit_note: 'Based on all recorded costs.',
      low_stock_count: 0,
      transaction_count: 0,
      customer_count: 0,
    },
    isLoading: false,
    error: null,
  }),
  useTransactions: () => ({ data: [] }),
  useRevenueTrend: () => ({ data: [] }),
  useBusinessId: () => 1,
}))

vi.mock('../../store/authStore', () => {
  const state = {
    business: { id: 1, name: 'Savitri Papad Enterprise', business_type: 'food' },
    user: { full_name: 'Savitri Devi', email: 'savitri@sakhi.com' },
  }
  return {
    useAuthStore: (sel) => (typeof sel === 'function' ? sel(state) : state),
  }
})

vi.mock('react-router-dom', async () => {
  const actual = await vi.importActual('react-router-dom')
  return {
    ...actual,
    Link: ({ children, to, className }) => (
      <a href={to} className={className}>
        {children}
      </a>
    ),
  }
})

import DashboardPage from '../../pages/dashboard/DashboardPage'

describe('DashboardPage Component', () => {
  it('renders welcome banner with actual business name', () => {
    render(<DashboardPage />)
    expect(screen.getByText(/Savitri Papad Enterprise/i)).toBeInTheDocument()
  })

  it('displays empty state when zero transactions exist in history', () => {
    render(<DashboardPage />)
    expect(screen.getByText(/No entries logged/i)).toBeInTheDocument()
  })

  it('renders primary KPI titles correctly', () => {
    render(<DashboardPage />)
    expect(screen.getByText(/Total Sales Revenue/i)).toBeInTheDocument()
    expect(screen.getByText(/Outstanding Credit/i)).toBeInTheDocument()
    expect(screen.getByText(/Cash Received/i)).toBeInTheDocument()
  })
})
