import { useState } from 'react'
import {
  useCustomers,
  useCreateCustomer,
  useRecordPayment,
} from '../../hooks/useApi'
import { formatCurrency } from '../../lib/utils'
import EmptyState from '../../components/ui/EmptyState'
import LoadingSpinner from '../../components/ui/LoadingSpinner'
import { Users, Plus, Phone, AlertCircle, X, CheckCircle } from 'lucide-react'

export default function CustomersPage() {
  const [isAddModalOpen, setIsAddModalOpen] = useState(false)
  const [selectedCustomer, setSelectedCustomer] = useState(null)
  const { data: customers, isLoading } = useCustomers()

  const totalOutstanding = (customers || []).reduce(
    (acc, c) => acc + (parseFloat(c.outstanding_balance) || 0),
    0
  )

  return (
    <div className="space-y-6 max-w-7xl mx-auto">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-gray-900 tracking-tight">Customer Credit Management</h1>
          <p className="text-xs text-gray-500 mt-1">
            Monitor client credit, log settlements, and protect cash flow
          </p>
        </div>
        <button
          onClick={() => setIsAddModalOpen(true)}
          className="btn-primary flex items-center gap-2 self-start text-xs font-semibold py-2.5"
        >
          <Plus className="w-4 h-4" />
          <span>Add Customer</span>
        </button>
      </div>

      {/* Credit Summary Card */}
      <div className="card bg-gradient-to-r from-purple-50 to-amber-50/40 border-purple-100 flex items-center justify-between">
        <div>
          <span className="text-xs uppercase font-bold text-gray-400">Total Outstanding Receivables</span>
          <p className="text-3xl font-extrabold text-amber-700 mt-1">{formatCurrency(totalOutstanding)}</p>
          <p className="text-xs text-gray-500 mt-0.5">Sum of all pending credit sales across all customers</p>
        </div>
        <div className="text-right">
          <span className="badge-purple font-semibold">{customers?.length ?? 0} Registered Clients</span>
        </div>
      </div>

      <div className="card p-0 overflow-hidden">
        {isLoading ? (
          <div className="py-16 flex justify-center"><LoadingSpinner /></div>
        ) : !customers || customers.length === 0 ? (
          <EmptyState
            icon={Users}
            title="No customers recorded"
            description="Add recurring buyers and retail clients to track who owes credit and log partial or full payments."
            action={
              <button onClick={() => setIsAddModalOpen(true)} className="btn-primary text-xs mt-2">
                Register Customer
              </button>
            }
          />
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs border-collapse">
              <thead>
                <tr className="bg-lavender-50/60 border-b border-purple-100 text-gray-600 font-semibold">
                  <th className="py-3 px-4">Customer Name</th>
                  <th className="py-3 px-4">Contact Phone</th>
                  <th className="py-3 px-4">Address</th>
                  <th className="py-3 px-4">Outstanding Credit Balance</th>
                  <th className="py-3 px-4 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-100">
                {customers.map((c) => {
                  const bal = parseFloat(c.outstanding_balance) || 0
                  return (
                    <tr key={c.id} className="hover:bg-purple-50/20">
                      <td className="py-3 px-4 font-bold text-gray-900">{c.name}</td>
                      <td className="py-3 px-4 text-gray-600">
                        {c.phone ? (
                          <span className="flex items-center gap-1">
                            <Phone className="w-3 h-3 text-gray-400" /> {c.phone}
                          </span>
                        ) : '—'}
                      </td>
                      <td className="py-3 px-4 text-gray-500 max-w-xs truncate">{c.address || '—'}</td>
                      <td className="py-3 px-4 font-bold text-sm">
                        {bal > 0 ? (
                          <span className="text-amber-700 bg-amber-50 px-2 py-0.5 rounded-md">
                            {formatCurrency(bal)}
                          </span>
                        ) : (
                          <span className="text-emerald-700">₹0 (Clear)</span>
                        )}
                      </td>
                      <td className="py-3 px-4 text-right">
                        <button
                          onClick={() => setSelectedCustomer(c)}
                          className="btn-secondary py-1 px-3 text-xs font-semibold"
                        >
                          Record Payment
                        </button>
                      </td>
                    </tr>
                  )
                })}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {isAddModalOpen && <AddCustomerModal onClose={() => setIsAddModalOpen(false)} />}
      {selectedCustomer && (
        <PaymentModal customer={selectedCustomer} onClose={() => setSelectedCustomer(null)} />
      )}
    </div>
  )
}

function AddCustomerModal({ onClose }) {
  const [form, setForm] = useState({ name: '', phone: '', address: '', notes: '' })
  const createMutation = useCreateCustomer()

  const handleSubmit = (e) => {
    e.preventDefault()
    createMutation.mutate(form, { onSuccess: () => onClose() })
  }

  return (
    <div className="fixed inset-0 z-50 bg-black/40 backdrop-blur-sm flex items-center justify-center p-4">
      <div className="card max-w-md w-full p-6 shadow-2xl">
        <div className="flex justify-between items-center mb-4 border-b pb-3">
          <h2 className="text-base font-bold text-gray-900">Add Customer Record</h2>
          <button onClick={onClose} className="text-gray-400 hover:text-gray-600"><X className="w-5 h-5" /></button>
        </div>
        <form onSubmit={handleSubmit} className="space-y-4 text-xs">
          <div>
            <label className="label">Customer Name *</label>
            <input
              type="text"
              required
              placeholder="e.g. Geetha Ben"
              className="input-field"
              value={form.name}
              onChange={(e) => setForm({ ...form, name: e.target.value })}
            />
          </div>
          <div>
            <label className="label">Phone Number</label>
            <input
              type="tel"
              placeholder="e.g. 9876543210"
              className="input-field"
              value={form.phone}
              onChange={(e) => setForm({ ...form, phone: e.target.value })}
            />
          </div>
          <div>
            <label className="label">Address / Village / Town</label>
            <input
              type="text"
              placeholder="e.g. Gandhi Bazar, Hubli"
              className="input-field"
              value={form.address}
              onChange={(e) => setForm({ ...form, address: e.target.value })}
            />
          </div>
          <div>
            <label className="label">Notes</label>
            <textarea
              rows={2}
              placeholder="Credit terms or remarks"
              className="input-field"
              value={form.notes}
              onChange={(e) => setForm({ ...form, notes: e.target.value })}
            />
          </div>
          <div className="flex justify-end gap-2 pt-3 border-t">
            <button type="button" onClick={onClose} className="btn-secondary py-2 px-3">Cancel</button>
            <button type="submit" disabled={createMutation.isPending} className="btn-primary py-2 px-4">
              {createMutation.isPending ? 'Saving…' : 'Save Customer'}
            </button>
          </div>
        </form>
      </div>
    </div>
  )
}

function PaymentModal({ customer, onClose }) {
  const [amount, setAmount] = useState('')
  const [paymentDate, setPaymentDate] = useState(new Date().toISOString().split('T')[0])
  const [paymentMethod, setPaymentMethod] = useState('cash')
  const [notes, setNotes] = useState('')

  const recordMutation = useRecordPayment()

  const handleSubmit = (e) => {
    e.preventDefault()
    const amt = parseFloat(amount)
    if (isNaN(amt) || amt <= 0) {
      alert('Please enter a valid payment amount')
      return
    }

    recordMutation.mutate(
      {
        customerId: customer.id,
        data: {
          amount: amt.toString(),
          payment_date: new Date(paymentDate).toISOString(),
          payment_method: paymentMethod,
          notes,
        },
      },
      { onSuccess: () => onClose() }
    )
  }

  return (
    <div className="fixed inset-0 z-50 bg-black/40 backdrop-blur-sm flex items-center justify-center p-4">
      <div className="card max-w-md w-full p-6 shadow-2xl">
        <div className="flex justify-between items-center mb-4 border-b pb-3">
          <div>
            <h2 className="text-base font-bold text-gray-900">Record Credit Payment</h2>
            <p className="text-xs text-gray-500">{customer.name} • Current Balance: ₹{customer.outstanding_balance}</p>
          </div>
          <button onClick={onClose} className="text-gray-400 hover:text-gray-600"><X className="w-5 h-5" /></button>
        </div>
        <form onSubmit={handleSubmit} className="space-y-4 text-xs">
          <div>
            <label className="label">Settlement Amount (₹) *</label>
            <input
              type="number"
              step="any"
              required
              placeholder="0.00"
              className="input-field font-bold text-sm"
              value={amount}
              onChange={(e) => setAmount(e.target.value)}
            />
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="label">Date</label>
              <input
                type="date"
                className="input-field"
                value={paymentDate}
                onChange={(e) => setPaymentDate(e.target.value)}
              />
            </div>
            <div>
              <label className="label">Payment Method</label>
              <select
                className="input-field"
                value={paymentMethod}
                onChange={(e) => setPaymentMethod(e.target.value)}
              >
                <option value="cash">Cash</option>
                <option value="upi">UPI / GPay / PhonePe</option>
                <option value="bank_transfer">Bank Transfer</option>
                <option value="cheque">Cheque</option>
              </select>
            </div>
          </div>
          <div>
            <label className="label">Remarks</label>
            <input
              type="text"
              placeholder="e.g. Paid weekly installment"
              className="input-field"
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
            />
          </div>
          <div className="flex justify-end gap-2 pt-3 border-t">
            <button type="button" onClick={onClose} className="btn-secondary py-2 px-3">Cancel</button>
            <button type="submit" disabled={recordMutation.isPending} className="btn-primary py-2 px-4 font-bold">
              {recordMutation.isPending ? 'Recording…' : 'Confirm Settlement'}
            </button>
          </div>
        </form>
      </div>
    </div>
  )
}
