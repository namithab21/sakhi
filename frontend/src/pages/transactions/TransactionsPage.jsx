import { useState } from 'react'
import {
  useTransactions,
  useCreateTransaction,
  useDeleteTransaction,
  useCustomers,
  useProducts,
  useRawMaterials,
} from '../../hooks/useApi'
import { formatCurrency, formatDate, transactionTypeLabel, transactionTypeColor } from '../../lib/utils'
import EmptyState from '../../components/ui/EmptyState'
import LoadingSpinner from '../../components/ui/LoadingSpinner'
import TransactionModal from './TransactionModal'
import { Plus, Search, Filter, Trash2, Calendar, Receipt } from 'lucide-react'

export default function TransactionsPage() {
  const [filterType, setFilterType] = useState('')
  const [search, setSearch] = useState('')
  const [isModalOpen, setIsModalOpen] = useState(false)

  const { data: transactions, isLoading } = useTransactions(
    filterType ? { transaction_type: filterType } : {}
  )
  const deleteMutation = useDeleteTransaction()

  const filtered = (transactions || []).filter((tx) => {
    if (!search) return true
    const term = search.toLowerCase()
    return (
      tx.notes?.toLowerCase().includes(term) ||
      tx.transaction_type?.toLowerCase().includes(term) ||
      tx.id.toString().includes(term)
    )
  })

  const handleDelete = (id) => {
    if (window.confirm(`Are you sure you want to delete transaction #${id}? This will adjust inventory and credit balances.`)) {
      deleteMutation.mutate(id)
    }
  }

  return (
    <div className="space-y-6 max-w-7xl mx-auto">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-gray-900 tracking-tight">Transactions Ledger</h1>
          <p className="text-xs text-gray-500 mt-1">
            Complete record of sales, purchases, expenses, and credit settlements
          </p>
        </div>
        <button
          onClick={() => setIsModalOpen(true)}
          className="btn-primary flex items-center gap-2 self-start text-xs font-semibold py-2.5"
        >
          <Plus className="w-4 h-4" />
          <span>New Transaction</span>
        </button>
      </div>

      {/* Filter bar */}
      <div className="card p-4 flex flex-col md:flex-row gap-3 items-center justify-between">
        <div className="relative w-full md:w-80">
          <Search className="w-4 h-4 text-gray-400 absolute left-3 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            placeholder="Search notes, IDs, categories…"
            className="input-field pl-9 py-2 text-xs"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
          />
        </div>

        <div className="flex items-center gap-2 w-full md:w-auto">
          <Filter className="w-4 h-4 text-gray-400" />
          <select
            className="input-field py-2 text-xs w-full md:w-48"
            value={filterType}
            onChange={(e) => setFilterType(e.target.value)}
          >
            <option value="">All Categories</option>
            <option value="sale">Sales</option>
            <option value="purchase">Purchases</option>
            <option value="expense">Operating Expenses</option>
            <option value="customer_payment">Customer Payments</option>
            <option value="return">Returns</option>
            <option value="wastage">Wastage</option>
          </select>
        </div>
      </div>

      {/* Table */}
      <div className="card p-0 overflow-hidden">
        {isLoading ? (
          <div className="py-16 flex flex-col items-center justify-center space-y-2">
            <LoadingSpinner />
            <p className="text-xs text-gray-400">Loading ledger…</p>
          </div>
        ) : filtered.length === 0 ? (
          <EmptyState
            icon={Receipt}
            title={filterType ? "No transactions matching filter" : "No business records yet"}
            description="All financial entries must originate from real business operations. Log your first sale, material purchase, or utility expense."
            action={
              <button onClick={() => setIsModalOpen(true)} className="btn-primary text-xs mt-2">
                Add Transaction
              </button>
            }
          />
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse text-xs">
              <thead>
                <tr className="bg-lavender-50/60 border-b border-purple-100 text-gray-600 font-semibold">
                  <th className="py-3.5 px-4">ID</th>
                  <th className="py-3.5 px-4">Date</th>
                  <th className="py-3.5 px-4">Type</th>
                  <th className="py-3.5 px-4">Total Amount</th>
                  <th className="py-3.5 px-4">Cash Received</th>
                  <th className="py-3.5 px-4">Credit Amount</th>
                  <th className="py-3.5 px-4">Method</th>
                  <th className="py-3.5 px-4">Notes</th>
                  <th className="py-3.5 px-4 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-100">
                {filtered.map((tx) => (
                  <tr key={tx.id} className="hover:bg-purple-50/30 transition-colors">
                    <td className="py-3 px-4 font-mono font-medium text-gray-500">#{tx.id}</td>
                    <td className="py-3 px-4 text-gray-600">{formatDate(tx.transaction_date)}</td>
                    <td className="py-3 px-4">
                      <span className={transactionTypeColor(tx.transaction_type)}>
                        {transactionTypeLabel(tx.transaction_type)}
                      </span>
                    </td>
                    <td className="py-3 px-4 font-bold text-gray-900">
                      {formatCurrency(tx.total_amount)}
                    </td>
                    <td className="py-3 px-4 text-emerald-700 font-medium">
                      {formatCurrency(tx.cash_amount)}
                    </td>
                    <td className="py-3 px-4 text-amber-700 font-medium">
                      {tx.credit_amount > 0 ? formatCurrency(tx.credit_amount) : '—'}
                    </td>
                    <td className="py-3 px-4 capitalize text-gray-600">
                      {tx.payment_method || '—'}
                    </td>
                    <td className="py-3 px-4 text-gray-500 max-w-xs truncate">
                      {tx.notes || (tx.items?.length ? `${tx.items.length} item(s)` : '—')}
                    </td>
                    <td className="py-3 px-4 text-right">
                      <button
                        onClick={() => handleDelete(tx.id)}
                        disabled={deleteMutation.isPending}
                        className="text-gray-400 hover:text-rose-600 p-1 rounded-md hover:bg-rose-50 transition-colors"
                        title="Delete transaction"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {isModalOpen && <TransactionModal onClose={() => setIsModalOpen(false)} />}
    </div>
  )
}
