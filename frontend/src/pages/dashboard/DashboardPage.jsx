import { useDashboard, useTransactions, useRevenueTrend } from '../../hooks/useApi'
import StatCard from '../../components/ui/StatCard'
import LoadingSpinner from '../../components/ui/LoadingSpinner'
import EmptyState from '../../components/ui/EmptyState'
import {
  TrendingUp,
  DollarSign,
  CreditCard,
  AlertCircle,
  Package,
  Users,
  Mic,
  Plus,
  ArrowRight,
  Info,
} from 'lucide-react'
import {
  LineChart,
  Line,
  XAxis,
  YAxis,
  Tooltip,
  ResponsiveContainer,
  CartesianGrid,
  Legend,
} from 'recharts'
import { Link } from 'react-router-dom'
import { useAuthStore } from '../../store/authStore'
import { formatCurrency, formatDate, transactionTypeLabel, transactionTypeColor } from '../../lib/utils'

export default function DashboardPage() {
  const { business } = useAuthStore()
  const { data: dashboard, isLoading, error } = useDashboard()
  const { data: transactions } = useTransactions({ limit: 5 })
  const { data: trend } = useRevenueTrend(6)

  if (isLoading) {
    return (
      <div className="flex flex-col items-center justify-center h-80 space-y-3">
        <LoadingSpinner size="lg" />
        <p className="text-xs text-gray-400">Loading business intelligence…</p>
      </div>
    )
  }

  if (error) {
    return (
      <div className="card text-center py-10">
        <p className="text-sm font-semibold text-rose-600 mb-2">Unable to load dashboard data</p>
        <p className="text-xs text-gray-500">Please make sure the backend service is running.</p>
      </div>
    )
  }

  const hasTrendData = trend && trend.length > 0 && trend.some((t) => t.revenue > 0 || t.expenses > 0)
  const hasTransactions = transactions && transactions.length > 0

  return (
    <div className="space-y-6 max-w-7xl mx-auto">
      {/* Top Banner */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 bg-gradient-to-r from-lavender-700 via-purple-700 to-lavender-800 rounded-3xl p-6 text-white shadow-md">
        <div>
          <span className="text-xs uppercase font-bold tracking-widest text-lavender-200">Executive Overview</span>
          <h1 className="text-2xl font-bold mt-1">Welcome back, {business?.name}!</h1>
          <p className="text-xs text-lavender-200 mt-1">
            Real-time business telemetry verified from actual database entries.
          </p>
        </div>
        <div className="flex items-center gap-3">
          <Link
            to="/voice"
            className="flex items-center gap-2 bg-white/10 hover:bg-white/20 text-white px-4 py-2.5 rounded-xl text-xs font-semibold backdrop-blur-sm transition-all border border-white/20"
          >
            <Mic className="w-4 h-4 text-lavender-300 animate-pulse" />
            <span>Voice Entry</span>
          </Link>
          <Link
            to="/transactions"
            className="flex items-center gap-2 bg-white text-lavender-900 hover:bg-lavender-50 px-4 py-2.5 rounded-xl text-xs font-bold transition-all shadow-sm"
          >
            <Plus className="w-4 h-4" />
            <span>Record Entry</span>
          </Link>
        </div>
      </div>

      {/* KPI Cards: Revenue, Expenses, Cash Received, Outstanding Credit */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <StatCard
          title="Total Sales Revenue"
          value={formatCurrency(dashboard?.total_revenue)}
          icon={TrendingUp}
          color="purple"
          subtitle="All confirmed sales"
        />
        <StatCard
          title="Recorded Expenses"
          value={formatCurrency(dashboard?.total_expenses)}
          icon={DollarSign}
          color="red"
          subtitle="Purchases & operating costs"
        />
        <StatCard
          title="Cash Received"
          value={formatCurrency(dashboard?.cash_received)}
          icon={CreditCard}
          color="green"
          subtitle="Cash & credit payments only"
        />
        <StatCard
          title="Outstanding Credit"
          value={formatCurrency(dashboard?.outstanding_receivables)}
          icon={AlertCircle}
          color="orange"
          subtitle="Receivables owed by customers"
        />
      </div>

      {/* Profitability & Operational Health row */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        <StatCard
          title="Estimated Margin / Profit"
          value={dashboard?.estimated_profit != null ? formatCurrency(dashboard.estimated_profit) : 'Not Available'}
          icon={TrendingUp}
          color="green"
          note={dashboard?.profit_note}
        />
        <StatCard
          title="Low Stock Items"
          value={dashboard?.low_stock_count ?? 0}
          icon={Package}
          color={dashboard?.low_stock_count > 0 ? 'red' : 'blue'}
          subtitle={dashboard?.low_stock_count > 0 ? 'Action needed: replenish inventory' : 'All stocks above threshold'}
        />
        <StatCard
          title="Active Customers"
          value={dashboard?.customer_count ?? 0}
          icon={Users}
          color="purple"
          subtitle={`${dashboard?.transaction_count ?? 0} lifetime transactions logged`}
        />
      </div>

      {/* Chart and Recent Entries Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Trend Chart (2 cols) */}
        <div className="card lg:col-span-2">
          <div className="flex items-center justify-between mb-4">
            <div>
              <h2 className="text-base font-bold text-gray-800">Sales Revenue vs. Expenses</h2>
              <p className="text-xs text-gray-400">Monthly trajectory from registered transactions</p>
            </div>
            <Link to="/analytics" className="text-xs text-lavender-600 font-semibold hover:underline flex items-center gap-1">
              <span>Deep Dive</span>
              <ArrowRight className="w-3 h-3" />
            </Link>
          </div>

          {!hasTrendData ? (
            <EmptyState
              title="No financial trends recorded yet"
              description="Once you record sales or expense transactions, your verified monthly revenue comparison will display here."
              action={
                <Link to="/transactions" className="btn-secondary text-xs mt-2">
                  Add Your First Transaction
                </Link>
              }
            />
          ) : (
            <div className="h-64 w-full">
              <ResponsiveContainer width="100%" height="100%">
                <LineChart data={trend} margin={{ top: 10, right: 10, left: 0, bottom: 0 }}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#f3f4f6" />
                  <XAxis dataKey="period" tick={{ fontSize: 11, fill: '#9ca3af' }} />
                  <YAxis
                    tick={{ fontSize: 11, fill: '#9ca3af' }}
                    tickFormatter={(v) => `₹${v >= 1000 ? (v / 1000).toFixed(0) + 'k' : v}`}
                  />
                  <Tooltip
                    formatter={(v, name) => [
                      formatCurrency(v),
                      name === 'revenue' ? 'Revenue' : 'Expenses',
                    ]}
                  />
                  <Legend />
                  <Line
                    type="monotone"
                    dataKey="revenue"
                    stroke="#7c3aed"
                    strokeWidth={2.5}
                    dot={{ fill: '#7c3aed', r: 3 }}
                    name="Revenue"
                  />
                  <Line
                    type="monotone"
                    dataKey="expenses"
                    stroke="#f97316"
                    strokeWidth={2.5}
                    dot={{ fill: '#f97316', r: 3 }}
                    name="Expenses"
                  />
                </LineChart>
              </ResponsiveContainer>
            </div>
          )}
        </div>

        {/* Recent Transactions (1 col) */}
        <div className="card">
          <div className="flex items-center justify-between mb-4">
            <div>
              <h2 className="text-base font-bold text-gray-800">Recent Activity</h2>
              <p className="text-xs text-gray-400">Latest business ledger entries</p>
            </div>
            <Link to="/transactions" className="text-xs text-lavender-600 font-semibold hover:underline">
              View All
            </Link>
          </div>

          {!hasTransactions ? (
            <EmptyState
              title="No entries logged"
              description="Every sale, purchase or expense you add will show up here in real time."
            />
          ) : (
            <div className="divide-y divide-gray-100">
              {transactions.slice(0, 5).map((tx) => (
                <div key={tx.id} className="py-3 flex items-center justify-between text-xs">
                  <div>
                    <div className="flex items-center gap-2">
                      <span className={transactionTypeColor(tx.transaction_type)}>
                        {transactionTypeLabel(tx.transaction_type)}
                      </span>
                      <span className="text-gray-400 font-medium">#{tx.id}</span>
                    </div>
                    <p className="text-gray-500 mt-1">{formatDate(tx.transaction_date)}</p>
                  </div>
                  <div className="text-right">
                    <p
                      className={`font-bold ${
                        tx.transaction_type === 'sale'
                          ? 'text-emerald-600'
                          : tx.transaction_type === 'customer_payment'
                          ? 'text-lavender-600'
                          : 'text-rose-600'
                      }`}
                    >
                      {tx.transaction_type === 'sale' ? '+' : '-'}
                      {formatCurrency(tx.total_amount)}
                    </p>
                    {tx.credit_amount > 0 && (
                      <span className="text-[10px] text-amber-600 font-medium block">
                        Credit: {formatCurrency(tx.credit_amount)}
                      </span>
                    )}
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>

      {/* Advisor Teaser */}
      <div className="card bg-gradient-to-r from-purple-50 via-lavender-50 to-white border-lavender-200 flex flex-col md:flex-row items-center justify-between gap-4">
        <div className="flex items-start gap-3">
          <div className="w-10 h-10 rounded-xl bg-lavender-600 text-white flex items-center justify-center shrink-0">
            <Info className="w-5 h-5" />
          </div>
          <div>
            <h3 className="text-sm font-bold text-gray-900">SAKHI AI Business Advisor</h3>
            <p className="text-xs text-gray-500 mt-0.5">
              Ask questions about outstanding customer balances, material restocking, and product profitability in Kannada, Hindi, or English.
            </p>
          </div>
        </div>
        <Link to="/advisor" className="btn-primary text-xs shrink-0 py-2">
          Consult SAKHI Advisor
        </Link>
      </div>
    </div>
  )
}
