import { useState } from 'react'
import {
  useProducts,
  useRawMaterials,
  useCreateProduct,
  useCreateRawMaterial,
} from '../../hooks/useApi'
import { formatCurrency } from '../../lib/utils'
import EmptyState from '../../components/ui/EmptyState'
import LoadingSpinner from '../../components/ui/LoadingSpinner'
import { Package, Plus, AlertTriangle, Layers, X } from 'lucide-react'
import api from '../../lib/api'
import { useBusinessId } from '../../hooks/useApi'
import { useQueryClient } from '@tanstack/react-query'
import toast from 'react-hot-toast'

export default function InventoryPage() {
  const [activeTab, setActiveTab] = useState('products') // 'products' | 'raw_materials'
  const [isProductModalOpen, setIsProductModalOpen] = useState(false)
  const [isMaterialModalOpen, setIsMaterialModalOpen] = useState(false)

  const { data: products, isLoading: loadingProducts } = useProducts()
  const { data: rawMaterials, isLoading: loadingMaterials } = useRawMaterials()

  return (
    <div className="space-y-6 max-w-7xl mx-auto">
      {/* Top Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-gray-900 tracking-tight">Inventory Catalogue</h1>
          <p className="text-xs text-gray-500 mt-1">
            Track stock quantities, units of measurement, and low-stock replenishment alerts
          </p>
        </div>
        <div className="flex items-center gap-2">
          {activeTab === 'products' ? (
            <button
              onClick={() => setIsProductModalOpen(true)}
              className="btn-primary flex items-center gap-2 text-xs font-semibold py-2.5"
            >
              <Plus className="w-4 h-4" /> Add Finished Product
            </button>
          ) : (
            <button
              onClick={() => setIsMaterialModalOpen(true)}
              className="btn-primary flex items-center gap-2 text-xs font-semibold py-2.5"
            >
              <Plus className="w-4 h-4" /> Add Raw Material
            </button>
          )}
        </div>
      </div>

      {/* Tabs */}
      <div className="flex border-b border-gray-200">
        <button
          onClick={() => setActiveTab('products')}
          className={`py-3 px-6 text-xs font-bold border-b-2 transition-all flex items-center gap-2 ${
            activeTab === 'products'
              ? 'border-lavender-600 text-lavender-700 bg-lavender-50/50 rounded-t-xl'
              : 'border-transparent text-gray-500 hover:text-gray-700'
          }`}
        >
          <Package className="w-4 h-4" />
          <span>Finished Products ({products?.length ?? 0})</span>
        </button>
        <button
          onClick={() => setActiveTab('raw_materials')}
          className={`py-3 px-6 text-xs font-bold border-b-2 transition-all flex items-center gap-2 ${
            activeTab === 'raw_materials'
              ? 'border-lavender-600 text-lavender-700 bg-lavender-50/50 rounded-t-xl'
              : 'border-transparent text-gray-500 hover:text-gray-700'
          }`}
        >
          <Layers className="w-4 h-4" />
          <span>Raw Materials ({rawMaterials?.length ?? 0})</span>
        </button>
      </div>

      {/* Tab 1: Products */}
      {activeTab === 'products' && (
        <div className="card p-0 overflow-hidden">
          {loadingProducts ? (
            <div className="py-16 flex justify-center"><LoadingSpinner /></div>
          ) : !products || products.length === 0 ? (
            <EmptyState
              icon={Package}
              title="No finished products registered"
              description="Register items you manufacture, bake, stitch, or sell to track quantities and sales."
              action={
                <button onClick={() => setIsProductModalOpen(true)} className="btn-primary text-xs mt-2">
                  Add First Product
                </button>
              }
            />
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs border-collapse">
                <thead>
                  <tr className="bg-lavender-50/60 border-b border-purple-100 text-gray-600 font-semibold">
                    <th className="py-3 px-4">Product Name</th>
                    <th className="py-3 px-4">Current Stock</th>
                    <th className="py-3 px-4">Unit</th>
                    <th className="py-3 px-4">Selling Price</th>
                    <th className="py-3 px-4">Low Stock Warning Threshold</th>
                    <th className="py-3 px-4">Status</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-gray-100">
                  {products.map((p) => {
                    const isLow = p.low_stock_threshold != null && p.stock_quantity <= p.low_stock_threshold
                    return (
                      <tr key={p.id} className="hover:bg-purple-50/20">
                        <td className="py-3 px-4 font-semibold text-gray-800">{p.name}</td>
                        <td className={`py-3 px-4 font-bold text-sm ${isLow ? 'text-rose-600' : 'text-gray-900'}`}>
                          {p.stock_quantity}
                        </td>
                        <td className="py-3 px-4 text-gray-500">{p.unit}</td>
                        <td className="py-3 px-4 text-gray-700 font-medium">
                          {p.selling_price ? formatCurrency(p.selling_price) : 'Not Set'}
                        </td>
                        <td className="py-3 px-4 text-gray-500">
                          {p.low_stock_threshold != null ? `${p.low_stock_threshold} ${p.unit}` : 'None'}
                        </td>
                        <td className="py-3 px-4">
                          {isLow ? (
                            <span className="badge-red flex items-center gap-1 w-fit">
                              <AlertTriangle className="w-3 h-3" /> Low Stock
                            </span>
                          ) : (
                            <span className="badge-green w-fit">In Stock</span>
                          )}
                        </td>
                      </tr>
                    )
                  })}
                </tbody>
              </table>
            </div>
          )}
        </div>
      )}

      {/* Tab 2: Raw Materials */}
      {activeTab === 'raw_materials' && (
        <div className="card p-0 overflow-hidden">
          {loadingMaterials ? (
            <div className="py-16 flex justify-center"><LoadingSpinner /></div>
          ) : !rawMaterials || rawMaterials.length === 0 ? (
            <EmptyState
              icon={Layers}
              title="No raw materials registered"
              description="Register ingredients, fabric, packaging, and supplies consumed during production batches."
              action={
                <button onClick={() => setIsMaterialModalOpen(true)} className="btn-primary text-xs mt-2">
                  Add First Raw Material
                </button>
              }
            />
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs border-collapse">
                <thead>
                  <tr className="bg-lavender-50/60 border-b border-purple-100 text-gray-600 font-semibold">
                    <th className="py-3 px-4">Material Name</th>
                    <th className="py-3 px-4">Available Stock</th>
                    <th className="py-3 px-4">Unit</th>
                    <th className="py-3 px-4">Cost / Unit</th>
                    <th className="py-3 px-4">Low Stock Threshold</th>
                    <th className="py-3 px-4">Status</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-gray-100">
                  {rawMaterials.map((m) => {
                    const isLow = m.low_stock_threshold != null && m.stock_quantity <= m.low_stock_threshold
                    return (
                      <tr key={m.id} className="hover:bg-purple-50/20">
                        <td className="py-3 px-4 font-semibold text-gray-800">{m.name}</td>
                        <td className={`py-3 px-4 font-bold text-sm ${isLow ? 'text-rose-600' : 'text-gray-900'}`}>
                          {m.stock_quantity}
                        </td>
                        <td className="py-3 px-4 text-gray-500">{m.unit}</td>
                        <td className="py-3 px-4 text-gray-700 font-medium">
                          {m.cost_per_unit ? formatCurrency(m.cost_per_unit) : 'Not Recorded'}
                        </td>
                        <td className="py-3 px-4 text-gray-500">
                          {m.low_stock_threshold != null ? `${m.low_stock_threshold} ${m.unit}` : 'None'}
                        </td>
                        <td className="py-3 px-4">
                          {isLow ? (
                            <span className="badge-red flex items-center gap-1 w-fit">
                              <AlertTriangle className="w-3 h-3" /> Needs Restock
                            </span>
                          ) : (
                            <span className="badge-green w-fit">Available</span>
                          )}
                        </td>
                      </tr>
                    )
                  })}
                </tbody>
              </table>
            </div>
          )}
        </div>
      )}

      {/* Add Product Modal */}
      {isProductModalOpen && (
        <AddProductModal onClose={() => setIsProductModalOpen(false)} />
      )}

      {/* Add Material Modal */}
      {isMaterialModalOpen && (
        <AddMaterialModal onClose={() => setIsMaterialModalOpen(false)} />
      )}
    </div>
  )
}

function AddProductModal({ onClose }) {
  const [form, setForm] = useState({
    name: '',
    unit: 'packet',
    selling_price: '',
    low_stock_threshold: '10',
    description: '',
  })
  const createMutation = useCreateProduct()

  const handleSubmit = (e) => {
    e.preventDefault()
    createMutation.mutate(
      {
        name: form.name,
        unit: form.unit,
        selling_price: form.selling_price ? form.selling_price.toString() : null,
        low_stock_threshold: form.low_stock_threshold ? form.low_stock_threshold.toString() : null,
        description: form.description,
      },
      { onSuccess: () => onClose() }
    )
  }

  return (
    <div className="fixed inset-0 z-50 bg-black/40 backdrop-blur-sm flex items-center justify-center p-4">
      <div className="card max-w-md w-full p-6 shadow-2xl">
        <div className="flex justify-between items-center mb-4 border-b pb-3">
          <h2 className="text-base font-bold text-gray-900">Add Finished Product</h2>
          <button onClick={onClose} className="text-gray-400 hover:text-gray-600"><X className="w-5 h-5" /></button>
        </div>
        <form onSubmit={handleSubmit} className="space-y-4 text-xs">
          <div>
            <label className="label">Product Name *</label>
            <input
              type="text"
              required
              placeholder="e.g. Urad Dal Papad 200g"
              className="input-field"
              value={form.name}
              onChange={(e) => setForm({ ...form, name: e.target.value })}
            />
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="label">Unit *</label>
              <select
                className="input-field"
                value={form.unit}
                onChange={(e) => setForm({ ...form, unit: e.target.value })}
              >
                <option value="packet">Packet</option>
                <option value="piece">Piece</option>
                <option value="box">Box</option>
                <option value="kg">Kg</option>
                <option value="bottle">Bottle</option>
              </select>
            </div>
            <div>
              <label className="label">Selling Price (₹)</label>
              <input
                type="number"
                step="any"
                placeholder="25.00"
                className="input-field"
                value={form.selling_price}
                onChange={(e) => setForm({ ...form, selling_price: e.target.value })}
              />
            </div>
          </div>
          <div>
            <label className="label">Low Stock Alert Threshold</label>
            <input
              type="number"
              step="any"
              placeholder="e.g. 10"
              className="input-field"
              value={form.low_stock_threshold}
              onChange={(e) => setForm({ ...form, low_stock_threshold: e.target.value })}
            />
          </div>
          <div className="flex justify-end gap-2 pt-3 border-t">
            <button type="button" onClick={onClose} className="btn-secondary py-2 px-3">Cancel</button>
            <button type="submit" disabled={createMutation.isPending} className="btn-primary py-2 px-4">
              {createMutation.isPending ? 'Saving…' : 'Save Product'}
            </button>
          </div>
        </form>
      </div>
    </div>
  )
}

function AddMaterialModal({ onClose }) {
  const [form, setForm] = useState({
    name: '',
    unit: 'kg',
    cost_per_unit: '',
    low_stock_threshold: '5',
    description: '',
  })
  const createMutation = useCreateRawMaterial()

  const handleSubmit = (e) => {
    e.preventDefault()
    createMutation.mutate(
      {
        name: form.name,
        unit: form.unit,
        cost_per_unit: form.cost_per_unit ? form.cost_per_unit.toString() : null,
        low_stock_threshold: form.low_stock_threshold ? form.low_stock_threshold.toString() : null,
        description: form.description,
      },
      { onSuccess: () => onClose() }
    )
  }

  return (
    <div className="fixed inset-0 z-50 bg-black/40 backdrop-blur-sm flex items-center justify-center p-4">
      <div className="card max-w-md w-full p-6 shadow-2xl">
        <div className="flex justify-between items-center mb-4 border-b pb-3">
          <h2 className="text-base font-bold text-gray-900">Add Raw Material</h2>
          <button onClick={onClose} className="text-gray-400 hover:text-gray-600"><X className="w-5 h-5" /></button>
        </div>
        <form onSubmit={handleSubmit} className="space-y-4 text-xs">
          <div>
            <label className="label">Material Name *</label>
            <input
              type="text"
              required
              placeholder="e.g. Black Pepper, Urad Flour"
              className="input-field"
              value={form.name}
              onChange={(e) => setForm({ ...form, name: e.target.value })}
            />
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="label">Unit *</label>
              <select
                className="input-field"
                value={form.unit}
                onChange={(e) => setForm({ ...form, unit: e.target.value })}
              >
                <option value="kg">Kg</option>
                <option value="gram">Gram</option>
                <option value="litre">Litre</option>
                <option value="meter">Meter</option>
                <option value="piece">Piece</option>
              </select>
            </div>
            <div>
              <label className="label">Cost / Unit (₹)</label>
              <input
                type="number"
                step="any"
                placeholder="e.g. 120.00"
                className="input-field"
                value={form.cost_per_unit}
                onChange={(e) => setForm({ ...form, cost_per_unit: e.target.value })}
              />
            </div>
          </div>
          <div>
            <label className="label">Low Stock Threshold</label>
            <input
              type="number"
              step="any"
              placeholder="e.g. 5"
              className="input-field"
              value={form.low_stock_threshold}
              onChange={(e) => setForm({ ...form, low_stock_threshold: e.target.value })}
            />
          </div>
          <div className="flex justify-end gap-2 pt-3 border-t">
            <button type="button" onClick={onClose} className="btn-secondary py-2 px-3">Cancel</button>
            <button type="submit" disabled={createMutation.isPending} className="btn-primary py-2 px-4">
              {createMutation.isPending ? 'Saving…' : 'Save Raw Material'}
            </button>
          </div>
        </form>
      </div>
    </div>
  )
}
