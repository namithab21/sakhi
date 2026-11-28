import { useState } from 'react'
import {
  useProductionBatches,
  useCreateProductionBatch,
  useProducts,
  useRawMaterials,
} from '../../hooks/useApi'
import { formatCurrency, formatDate } from '../../lib/utils'
import EmptyState from '../../components/ui/EmptyState'
import LoadingSpinner from '../../components/ui/LoadingSpinner'
import { Factory, Plus, Trash2, X, AlertCircle } from 'lucide-react'

export default function ProductionPage() {
  const [isModalOpen, setIsModalOpen] = useState(false)
  const { data: batches, isLoading } = useProductionBatches()

  return (
    <div className="space-y-6 max-w-7xl mx-auto">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-gray-900 tracking-tight">Production & Batch Costing</h1>
          <p className="text-xs text-gray-500 mt-1">
            Track material consumption, packaging, wastage, and cost per finished unit
          </p>
        </div>
        <button
          onClick={() => setIsModalOpen(true)}
          className="btn-primary flex items-center gap-2 self-start text-xs font-semibold py-2.5"
        >
          <Plus className="w-4 h-4" />
          <span>New Production Batch</span>
        </button>
      </div>

      <div className="card p-0 overflow-hidden">
        {isLoading ? (
          <div className="py-16 flex justify-center"><LoadingSpinner /></div>
        ) : !batches || batches.length === 0 ? (
          <EmptyState
            icon={Factory}
            title="No production batches logged"
            description="Run batch-based manufacturing to deduct raw materials, calculate cost per unit, and increment finished goods atomically."
            action={
              <button onClick={() => setIsModalOpen(true)} className="btn-primary text-xs mt-2">
                Log First Batch
              </button>
            }
          />
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs border-collapse">
              <thead>
                <tr className="bg-lavender-50/60 border-b border-purple-100 text-gray-600 font-semibold">
                  <th className="py-3.5 px-4">Batch #</th>
                  <th className="py-3.5 px-4">Date</th>
                  <th className="py-3.5 px-4">Quantity Produced</th>
                  <th className="py-3.5 px-4">Wastage</th>
                  <th className="py-3.5 px-4">Material Cost</th>
                  <th className="py-3.5 px-4">Packaging & Other</th>
                  <th className="py-3.5 px-4">Total Recorded Cost</th>
                  <th className="py-3.5 px-4 font-bold text-lavender-900">Cost / Unit</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-100">
                {batches.map((b) => (
                  <tr key={b.id} className="hover:bg-purple-50/20">
                    <td className="py-3 px-4 font-mono font-medium text-gray-600">
                      {b.batch_number || `BATCH-${b.id}`}
                    </td>
                    <td className="py-3 px-4 text-gray-600">{formatDate(b.production_date)}</td>
                    <td className="py-3 px-4 font-bold text-gray-900">
                      {b.actual_quantity} {b.unit}
                    </td>
                    <td className="py-3 px-4 text-rose-600">
                      {b.wastage_quantity > 0 ? `${b.wastage_quantity} ${b.unit}` : '0'}
                    </td>
                    <td className="py-3 px-4 text-gray-700">{formatCurrency(b.material_cost)}</td>
                    <td className="py-3 px-4 text-gray-700">
                      {formatCurrency(parseFloat(b.packaging_cost) + parseFloat(b.other_direct_cost))}
                    </td>
                    <td className="py-3 px-4 font-semibold text-gray-900">
                      {formatCurrency(b.total_cost)}
                    </td>
                    <td className="py-3 px-4 font-bold text-lavender-700">
                      {b.cost_per_unit != null ? formatCurrency(b.cost_per_unit) : '—'}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {isModalOpen && <NewBatchModal onClose={() => setIsModalOpen(false)} />}
    </div>
  )
}

function NewBatchModal({ onClose }) {
  const { data: products } = useProducts()
  const { data: rawMaterials } = useRawMaterials()
  const createMutation = useCreateProductionBatch()

  const [productId, setProductId] = useState('')
  const [batchNumber, setBatchNumber] = useState(`BATCH-${Date.now().toString().slice(-4)}`)
  const [productionDate, setProductionDate] = useState(new Date().toISOString().split('T')[0])
  const [actualQuantity, setActualQuantity] = useState('')
  const [wastageQuantity, setWastageQuantity] = useState('0')
  const [unit, setUnit] = useState('piece')
  const [packagingCost, setPackagingCost] = useState('0')
  const [otherDirectCost, setOtherDirectCost] = useState('0')
  const [materials, setMaterials] = useState([])

  const handleProductSelect = (pid) => {
    setProductId(pid)
    const p = products?.find((prod) => prod.id === parseInt(pid))
    if (p) setUnit(p.unit)
  }

  const handleAddMaterial = () => {
    setMaterials([
      ...materials,
      {
        raw_material_id: '',
        material_name: '',
        quantity_used: 1,
        unit: 'kg',
        cost_per_unit: 0,
        total_cost: 0,
      },
    ])
  }

  const handleMaterialChange = (idx, field, val) => {
    const updated = [...materials]
    updated[idx][field] = val

    if (field === 'raw_material_id' && val) {
      const rm = rawMaterials?.find((m) => m.id === parseInt(val))
      if (rm) {
        updated[idx].material_name = rm.name
        updated[idx].unit = rm.unit
        updated[idx].cost_per_unit = rm.cost_per_unit || 0
        const q = parseFloat(updated[idx].quantity_used) || 1
        updated[idx].total_cost = (q * (rm.cost_per_unit || 0)).toFixed(2)
      }
    }

    if (field === 'quantity_used' || field === 'cost_per_unit') {
      const q = parseFloat(updated[idx].quantity_used) || 0
      const c = parseFloat(updated[idx].cost_per_unit) || 0
      updated[idx].total_cost = (q * c).toFixed(2)
    }

    setMaterials(updated)
  }

  const handleRemoveMaterial = (idx) => {
    setMaterials(materials.filter((_, i) => i !== idx))
  }

  const calcTotalMaterialCost = materials.reduce(
    (acc, m) => acc + (parseFloat(m.total_cost) || 0),
    0
  )
  const calcTotalCost =
    calcTotalMaterialCost + (parseFloat(packagingCost) || 0) + (parseFloat(otherDirectCost) || 0)
  const calcCostPerUnit =
    parseFloat(actualQuantity) > 0 ? (calcTotalCost / parseFloat(actualQuantity)).toFixed(2) : null

  const handleSubmit = (e) => {
    e.preventDefault()
    if (!actualQuantity || parseFloat(actualQuantity) <= 0) {
      alert('Please enter a valid finished quantity produced.')
      return
    }

    const payload = {
      product_id: productId ? parseInt(productId) : null,
      batch_number: batchNumber,
      production_date: new Date(productionDate).toISOString(),
      actual_quantity: actualQuantity.toString(),
      wastage_quantity: wastageQuantity.toString(),
      unit,
      packaging_cost: (parseFloat(packagingCost) || 0).toString(),
      other_direct_cost: (parseFloat(otherDirectCost) || 0).toString(),
      materials: materials.map((m) => ({
        raw_material_id: m.raw_material_id ? parseInt(m.raw_material_id) : null,
        material_name: m.material_name || 'Material',
        quantity_used: m.quantity_used.toString(),
        unit: m.unit,
        cost_per_unit: (parseFloat(m.cost_per_unit) || 0).toString(),
        total_cost: (parseFloat(m.total_cost) || 0).toString(),
      })),
    }

    createMutation.mutate(payload, {
      onSuccess: () => onClose(),
    })
  }

  return (
    <div className="fixed inset-0 z-50 bg-black/40 backdrop-blur-sm flex items-center justify-center p-4 overflow-y-auto">
      <div className="card max-w-2xl w-full p-6 shadow-2xl max-h-[90vh] overflow-y-auto">
        <div className="flex justify-between items-center mb-4 border-b pb-3">
          <div>
            <h2 className="text-base font-bold text-gray-900">Run Production Batch</h2>
            <p className="text-xs text-gray-400">Deducts raw materials & increments finished stock atomically</p>
          </div>
          <button onClick={onClose} className="text-gray-400 hover:text-gray-600">
            <X className="w-5 h-5" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="space-y-4 text-xs">
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <div>
              <label className="label">Product Produced</label>
              <select
                className="input-field"
                value={productId}
                onChange={(e) => handleProductSelect(e.target.value)}
              >
                <option value="">— Select Product —</option>
                {products?.map((p) => (
                  <option key={p.id} value={p.id}>
                    {p.name}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="label">Batch Number</label>
              <input
                type="text"
                className="input-field"
                value={batchNumber}
                onChange={(e) => setBatchNumber(e.target.value)}
              />
            </div>
            <div>
              <label className="label">Production Date</label>
              <input
                type="date"
                className="input-field"
                value={productionDate}
                onChange={(e) => setProductionDate(e.target.value)}
              />
            </div>
          </div>

          <div className="grid grid-cols-3 gap-3">
            <div>
              <label className="label">Finished Quantity Produced *</label>
              <input
                type="number"
                step="any"
                required
                placeholder="e.g. 50"
                className="input-field font-bold"
                value={actualQuantity}
                onChange={(e) => setActualQuantity(e.target.value)}
              />
            </div>
            <div>
              <label className="label">Unit</label>
              <input
                type="text"
                className="input-field"
                value={unit}
                onChange={(e) => setUnit(e.target.value)}
              />
            </div>
            <div>
              <label className="label">Wastage / Defective Quantity</label>
              <input
                type="number"
                step="any"
                className="input-field"
                value={wastageQuantity}
                onChange={(e) => setWastageQuantity(e.target.value)}
              />
            </div>
          </div>

          {/* Raw Materials Consumed */}
          <div className="border border-purple-100 rounded-xl p-3 bg-purple-50/20">
            <div className="flex justify-between items-center mb-2">
              <span className="font-bold text-gray-700">Raw Materials Consumed</span>
              <button
                type="button"
                onClick={handleAddMaterial}
                className="text-lavender-700 font-semibold hover:underline flex items-center gap-1"
              >
                <Plus className="w-3.5 h-3.5" /> Add Consumed Material
              </button>
            </div>

            {materials.map((m, idx) => (
              <div key={idx} className="grid grid-cols-12 gap-2 mb-2 items-center">
                <div className="col-span-4">
                  <select
                    className="input-field py-1"
                    value={m.raw_material_id}
                    onChange={(e) => handleMaterialChange(idx, 'raw_material_id', e.target.value)}
                  >
                    <option value="">Select Material</option>
                    {rawMaterials?.map((rm) => (
                      <option key={rm.id} value={rm.id}>
                        {rm.name} (Stock: {rm.stock_quantity} {rm.unit})
                      </option>
                    ))}
                  </select>
                </div>
                <div className="col-span-3">
                  <input
                    type="number"
                    step="any"
                    placeholder="Qty Used"
                    className="input-field py-1"
                    value={m.quantity_used}
                    onChange={(e) => handleMaterialChange(idx, 'quantity_used', e.target.value)}
                  />
                </div>
                <div className="col-span-2">
                  <input
                    type="number"
                    step="any"
                    placeholder="Rate"
                    className="input-field py-1"
                    value={m.cost_per_unit}
                    onChange={(e) => handleMaterialChange(idx, 'cost_per_unit', e.target.value)}
                  />
                </div>
                <div className="col-span-2 font-semibold text-gray-700 py-1">
                  ₹{m.total_cost}
                </div>
                <div className="col-span-1 text-right">
                  <button type="button" onClick={() => handleRemoveMaterial(idx)} className="text-gray-400 hover:text-rose-600">
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                </div>
              </div>
            ))}
          </div>

          {/* Overhead / Packaging */}
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="label">Packaging Cost (₹)</label>
              <input
                type="number"
                step="any"
                className="input-field"
                value={packagingCost}
                onChange={(e) => setPackagingCost(e.target.value)}
              />
            </div>
            <div>
              <label className="label">Other Direct Costs (₹)</label>
              <input
                type="number"
                step="any"
                className="input-field"
                value={otherDirectCost}
                onChange={(e) => setOtherDirectCost(e.target.value)}
              />
            </div>
          </div>

          {/* Summary Box */}
          <div className="bg-lavender-50 p-3 rounded-xl flex items-center justify-between border border-lavender-200">
            <div>
              <p className="text-gray-600">Total Batch Cost: <span className="font-bold text-gray-900">₹{calcTotalCost.toFixed(2)}</span></p>
              <p className="text-[11px] text-gray-500">Materials: ₹{calcTotalMaterialCost.toFixed(2)} + Packaging/Other: ₹{(parseFloat(packagingCost)||0) + (parseFloat(otherDirectCost)||0)}</p>
            </div>
            <div className="text-right">
              <span className="text-gray-600 block">Calculated Cost / Unit:</span>
              <span className="text-base font-extrabold text-lavender-800">
                {calcCostPerUnit != null ? `₹${calcCostPerUnit}` : '—'}
              </span>
            </div>
          </div>

          <div className="flex justify-end gap-2 pt-3 border-t">
            <button type="button" onClick={onClose} className="btn-secondary py-2 px-3">Cancel</button>
            <button type="submit" disabled={createMutation.isPending} className="btn-primary py-2 px-5 font-bold">
              {createMutation.isPending ? 'Processing Batch…' : 'Finalize & Update Inventory'}
            </button>
          </div>
        </form>
      </div>
    </div>
  )
}
