import { useState } from 'react'
import {
  useCreateTransaction,
  useCustomers,
  useProducts,
  useRawMaterials,
} from '../../hooks/useApi'
import { X, Plus, Trash2 } from 'lucide-react'

export default function TransactionModal({ onClose }) {
  const [transactionType, setTransactionType] = useState('sale')
  const [transactionDate, setTransactionDate] = useState(
    new Date().toISOString().split('T')[0]
  )
  const [totalAmount, setTotalAmount] = useState('')
  const [cashAmount, setCashAmount] = useState('')
  const [creditAmount, setCreditAmount] = useState('0')
  const [paymentMethod, setPaymentMethod] = useState('cash')
  const [customerId, setCustomerId] = useState('')
  const [notes, setNotes] = useState('')
  const [items, setItems] = useState([])

  const { data: customers } = useCustomers()
  const { data: products } = useProducts()
  const { data: rawMaterials } = useRawMaterials()

  const createMutation = useCreateTransaction()

  const handleAddItem = () => {
    setItems([
      ...items,
      {
        product_id: null,
        raw_material_id: null,
        description: '',
        quantity: 1,
        unit: 'piece',
        unit_price: 0,
        total_price: 0,
      },
    ])
  }

  const handleItemChange = (idx, field, value) => {
    const updated = [...items]
    updated[idx][field] = value

    if (field === 'quantity' || field === 'unit_price') {
      const q = parseFloat(updated[idx].quantity) || 0
      const p = parseFloat(updated[idx].unit_price) || 0
      updated[idx].total_price = (q * p).toFixed(2)
    }

    if (field === 'product_id' && value) {
      const prod = products?.find((p) => p.id === parseInt(value))
      if (prod) {
        updated[idx].description = prod.name
        updated[idx].unit = prod.unit
        if (prod.selling_price) {
          updated[idx].unit_price = prod.selling_price
          const q = parseFloat(updated[idx].quantity) || 1
          updated[idx].total_price = (q * prod.selling_price).toFixed(2)
        }
      }
    }

    setItems(updated)

    // Recalculate total if items exist
    const sum = updated.reduce((acc, it) => acc + (parseFloat(it.total_price) || 0), 0)
    if (sum > 0) {
      setTotalAmount(sum.toFixed(2))
      if (paymentMethod === 'cash') {
        setCashAmount(sum.toFixed(2))
        setCreditAmount('0')
      } else if (paymentMethod === 'credit') {
        setCreditAmount(sum.toFixed(2))
        setCashAmount('0')
      }
    }
  }

  const handleRemoveItem = (idx) => {
    const updated = items.filter((_, i) => i !== idx)
    setItems(updated)
    const sum = updated.reduce((acc, it) => acc + (parseFloat(it.total_price) || 0), 0)
    setTotalAmount(sum.toFixed(2))
  }

  const handleMethodChange = (m) => {
    setPaymentMethod(m)
    const total = parseFloat(totalAmount) || 0
    if (m === 'credit') {
      setCreditAmount(total.toFixed(2))
      setCashAmount('0')
    } else {
      setCashAmount(total.toFixed(2))
      setCreditAmount('0')
    }
  }

  const handleSubmit = (e) => {
    e.preventDefault()
    const tot = parseFloat(totalAmount)
    if (isNaN(tot) || tot <= 0) {
      alert('Total amount must be greater than zero.')
      return
    }

    const payload = {
      transaction_type: transactionType,
      transaction_date: new Date(transactionDate).toISOString(),
      total_amount: tot.toString(),
      cash_amount: (parseFloat(cashAmount) || 0).toString(),
      credit_amount: (parseFloat(creditAmount) || 0).toString(),
      payment_method: paymentMethod,
      customer_id: customerId ? parseInt(customerId) : null,
      notes,
      items: items.map((it) => ({
        product_id: it.product_id ? parseInt(it.product_id) : null,
        raw_material_id: it.raw_material_id ? parseInt(it.raw_material_id) : null,
        description: it.description || 'Item',
        quantity: it.quantity.toString(),
        unit: it.unit || 'unit',
        unit_price: it.unit_price.toString(),
        total_price: it.total_price.toString(),
      })),
      source: 'manual',
    }

    createMutation.mutate(payload, {
      onSuccess: () => onClose(),
    })
  }

  return (
    <div className="fixed inset-0 z-50 bg-black/40 backdrop-blur-sm flex items-center justify-center p-4 overflow-y-auto">
      <div className="card max-w-2xl w-full p-6 my-8 max-h-[90vh] overflow-y-auto shadow-2xl">
        <div className="flex items-center justify-between pb-4 border-b border-gray-100">
          <div>
            <h2 className="text-lg font-bold text-gray-900">Record New Business Transaction</h2>
            <p className="text-xs text-gray-400">All amounts directly update verified financial totals</p>
          </div>
          <button onClick={onClose} className="p-1 rounded-lg text-gray-400 hover:text-gray-600">
            <X className="w-5 h-5" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="space-y-4 mt-4">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="label">Transaction Type</label>
              <select
                className="input-field"
                value={transactionType}
                onChange={(e) => setTransactionType(e.target.value)}
              >
                <option value="sale">Sale (Customer Purchase)</option>
                <option value="purchase">Purchase (Raw Materials/Goods)</option>
                <option value="expense">Operating Expense</option>
                <option value="customer_payment">Customer Credit Payment</option>
                <option value="return">Product Return</option>
                <option value="wastage">Wastage / Spoiled Stock</option>
              </select>
            </div>

            <div>
              <label className="label">Date</label>
              <input
                type="date"
                className="input-field"
                value={transactionDate}
                onChange={(e) => setTransactionDate(e.target.value)}
                required
              />
            </div>
          </div>

          {/* Customer selection for sales/credit */}
          {(transactionType === 'sale' || transactionType === 'customer_payment') && (
            <div>
              <label className="label">Customer (Optional for cash, required for credit)</label>
              <select
                className="input-field"
                value={customerId}
                onChange={(e) => setCustomerId(e.target.value)}
              >
                <option value="">— Select Registered Customer —</option>
                {customers?.map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.name} {c.phone ? `(${c.phone})` : ''} — Bal: ₹{c.outstanding_balance}
                  </option>
                ))}
              </select>
            </div>
          )}

          {/* Items Section */}
          <div className="border border-purple-100 rounded-xl p-3 bg-purple-50/20">
            <div className="flex items-center justify-between mb-2">
              <span className="text-xs font-bold text-gray-700">Line Items (Optional)</span>
              <button
                type="button"
                onClick={handleAddItem}
                className="text-xs text-lavender-700 font-semibold hover:underline flex items-center gap-1"
              >
                <Plus className="w-3.5 h-3.5" /> Add Item
              </button>
            </div>

            {items.map((it, idx) => (
              <div key={idx} className="grid grid-cols-12 gap-2 mb-2 items-center text-xs">
                <div className="col-span-4">
                  <select
                    className="input-field py-1 text-xs"
                    value={it.product_id || ''}
                    onChange={(e) => handleItemChange(idx, 'product_id', e.target.value)}
                  >
                    <option value="">Custom Item</option>
                    {products?.map((p) => (
                      <option key={p.id} value={p.id}>
                        {p.name}
                      </option>
                    ))}
                  </select>
                </div>
                <div className="col-span-3">
                  <input
                    type="text"
                    placeholder="Description"
                    className="input-field py-1 text-xs"
                    value={it.description}
                    onChange={(e) => handleItemChange(idx, 'description', e.target.value)}
                  />
                </div>
                <div className="col-span-2">
                  <input
                    type="number"
                    step="any"
                    placeholder="Qty"
                    className="input-field py-1 text-xs"
                    value={it.quantity}
                    onChange={(e) => handleItemChange(idx, 'quantity', e.target.value)}
                  />
                </div>
                <div className="col-span-2">
                  <input
                    type="number"
                    step="any"
                    placeholder="Price"
                    className="input-field py-1 text-xs"
                    value={it.unit_price}
                    onChange={(e) => handleItemChange(idx, 'unit_price', e.target.value)}
                  />
                </div>
                <div className="col-span-1 text-right">
                  <button
                    type="button"
                    onClick={() => handleRemoveItem(idx)}
                    className="text-gray-400 hover:text-rose-600"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                </div>
              </div>
            ))}
          </div>

          {/* Amounts & Payment Method */}
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <div>
              <label className="label">Total Amount (₹) *</label>
              <input
                type="number"
                step="any"
                className="input-field font-semibold"
                placeholder="0.00"
                value={totalAmount}
                onChange={(e) => {
                  setTotalAmount(e.target.value)
                  if (paymentMethod === 'cash') setCashAmount(e.target.value)
                  if (paymentMethod === 'credit') setCreditAmount(e.target.value)
                }}
                required
              />
            </div>

            <div>
              <label className="label">Payment Type</label>
              <select
                className="input-field"
                value={paymentMethod}
                onChange={(e) => handleMethodChange(e.target.value)}
              >
                <option value="cash">Full Cash / UPI</option>
                <option value="credit">Full Credit (Receivable)</option>
                <option value="partial">Partial (Cash + Credit)</option>
              </select>
            </div>

            <div>
              <label className="label">Cash Received (₹)</label>
              <input
                type="number"
                step="any"
                className="input-field"
                placeholder="0.00"
                value={cashAmount}
                onChange={(e) => {
                  setCashAmount(e.target.value)
                  const tot = parseFloat(totalAmount) || 0
                  const csh = parseFloat(e.target.value) || 0
                  setCreditAmount(Math.max(0, tot - csh).toFixed(2))
                }}
              />
            </div>
          </div>

          {paymentMethod === 'partial' && (
            <div>
              <label className="label">Credit Balance (₹)</label>
              <input
                type="number"
                step="any"
                className="input-field bg-amber-50"
                value={creditAmount}
                readOnly
              />
            </div>
          )}

          <div>
            <label className="label">Notes / Narration</label>
            <textarea
              rows={2}
              className="input-field"
              placeholder="e.g. 5kg raw spices from wholesale market"
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
            />
          </div>

          <div className="flex justify-end gap-3 pt-3 border-t border-gray-100">
            <button
              type="button"
              onClick={onClose}
              className="btn-secondary text-xs px-4 py-2"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={createMutation.isPending}
              className="btn-primary text-xs px-5 py-2 font-bold"
            >
              {createMutation.isPending ? 'Saving…' : 'Confirm & Save'}
            </button>
          </div>
        </form>
      </div>
    </div>
  )
}
