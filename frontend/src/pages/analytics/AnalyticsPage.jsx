import { useDashboard, useRevenueTrend, useProducts } from '../../hooks/useApi'
import { formatCurrency } from '../../lib/utils'
import EmptyState from '../../components/ui/EmptyState'
import LoadingSpinner from '../../components/ui/LoadingSpinner'
import {
  BarChart,
  Bar,
  LineChart,
  Line,
  XAxis,
  YAxis,
  Tooltip,
  ResponsiveContainer,
  CartesianGrid,
  Legend,
} from 'recharts'
import { BarChart3, TrendingUp, DollarSign, Package } from 'lucide-react'

export default function AnalyticsPage() {
  const { data: dashboard, isLoading: loadingDash } = useDashboard()
  const { data: trend, isLoading: loadingTrend } = useRevenueTrend(12)
  const { data: products, isLoading: loadingProducts } = useProducts()

  if (loadingDash || loadingTrend || loadingProducts) {
    return (
      <div className="py-24 flex flex-col items-center justify-center space-y-3">
        <LoadingSpinner size="lg" />
        <p className="text-xs text-gray-400">Computing business metrics…</p>
      </div>
    )
  }

  const hasTrend = trend && trend.length > 0 && trend.some((t) => t.revenue > 0 || t.expenses > 0)
  const hasProducts = products && products.length > 0

  return (
    <div className="space-y-6 max-w-7xl mx-auto">
      <div>
        <h1 className="text-2xl font-bold text-gray-900 tracking-tight">Business Intelligence Analytics</h1>
        <p className="text-xs text-gray-500 mt-1">
          Explainable, deterministic calculations from actual operational records
        </p>
      </div>

      {/* KPI Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <div className="card">
          <span className="text-xs text-gray-500 font-medium">Net Sales Revenue</span>
          <p className="text-2xl font-bold text-lavender-800 mt-1">{formatCurrency(dashboard?.total_revenue)}</p>
          <p className="text-[11px] text-gray-400 mt-1">Total value of all confirmed customer sales</p>
        </div>
        <div className="card">
          <span className="text-xs text-gray-500 font-medium">Recorded Costs & Expenses</span>
          <p className="text-2xl font-bold text-rose-700 mt-1">{formatCurrency(dashboard?.total_expenses)}</p>
          <p className="text-[11px] text-gray-400 mt-1">Materials + recorded direct expenses</p>
        </div>
        <div className="card">
          <span className="text-xs text-gray-500 font-medium">Estimated Contribution / Profit</span>
          <p className="text-2xl font-bold text-emerald-700 mt-1">
            {dashboard?.estimated_profit != null ? formatCurrency(dashboard.estimated_profit) : 'Not Available'}
          </p>
          <p className="text-[10px] text-amber-700 font-medium mt-1">{dashboard?.profit_note}</p>
        </div>
      </div>

      {/* Chart 1: Revenue vs Expenses Trend */}
      <div className="card">
        <h2 className="text-base font-bold text-gray-800 mb-1">Financial Trajectory (12 Months)</h2>
        <p className="text-xs text-gray-400 mb-4">Monthly comparison of actual revenue vs recorded business expenses</p>

        {!hasTrend ? (
          <EmptyState
            icon={TrendingUp}
            title="Insufficient transaction history"
            description="Graphs are generated strictly from recorded entries. Log sales and expenses to visualize trends."
          />
        ) : (
          <div className="h-72 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={trend} margin={{ top: 10, right: 10, left: 0, bottom: 0 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="#f3f4f6" />
                <XAxis dataKey="period" tick={{ fontSize: 11 }} />
                <YAxis tick={{ fontSize: 11 }} tickFormatter={(v) => `₹${v >= 1000 ? (v / 1000).toFixed(0) + 'k' : v}`} />
                <Tooltip formatter={(v) => [formatCurrency(v)]} />
                <Legend />
                <Bar dataKey="revenue" fill="#7c3aed" radius={[4, 4, 0, 0]} name="Sales Revenue" />
                <Bar dataKey="expenses" fill="#f97316" radius={[4, 4, 0, 0]} name="Expenses" />
              </BarChart>
            </ResponsiveContainer>
          </div>
        )}
      </div>

      {/* Chart 2: Product Inventory Levels */}
      <div className="card">
        <h2 className="text-base font-bold text-gray-800 mb-1">Current Stock Levels by Product</h2>
        <p className="text-xs text-gray-400 mb-4">Real inventory balances versus threshold warnings</p>

        {!hasProducts ? (
          <EmptyState
            icon={Package}
            title="No product inventory data"
            description="Add products to your catalogue to track stock depletion and replenishment."
          />
        ) : (
          <div className="h-64 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart
                data={products.map((p) => ({
                  name: p.name,
                  stock: parseFloat(p.stock_quantity),
                  threshold: p.low_stock_threshold ? parseFloat(p.low_stock_threshold) : 0,
                }))}
                margin={{ top: 10, right: 10, left: 0, bottom: 20 }}
              >
                <CartesianGrid strokeDasharray="3 3" stroke="#f3f4f6" />
                <XAxis dataKey="name" tick={{ fontSize: 11 }} angle={-15} textAnchor="end" />
                <YAxis tick={{ fontSize: 11 }} />
                <Tooltip />
                <Legend />
                <Bar dataKey="stock" fill="#8b5cf6" radius={[4, 4, 0, 0]} name="Current Stock Units" />
                <Bar dataKey="threshold" fill="#cbd5e1" radius={[4, 4, 0, 0]} name="Threshold Alert" />
              </BarChart>
            </ResponsiveContainer>
          </div>
        )}
      </div>
    </div>
  )
}
