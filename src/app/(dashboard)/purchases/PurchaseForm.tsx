'use client'

import { useState } from 'react'
import { Plus, Trash2 } from 'lucide-react'
import { createPurchase } from './actions'

interface PurchaseItem {
  productId: number | string
  quantity: number
  cost: number
}

interface Supplier {
  id: number
  name: string
}

interface Product {
  id: number
  name: string
  cost: number
}

interface PurchaseFormProps {
  suppliers: Supplier[]
  products: Product[]
}

export default function PurchaseForm({ suppliers, products }: PurchaseFormProps) {
  const [isOpen, setIsOpen] = useState(false)
  const [supplierId, setSupplierId] = useState('')
  const [items, setItems] = useState<PurchaseItem[]>([{ productId: products[0]?.id || '', quantity: 1, cost: 0 }])

  const addItem = () => {
    setItems([...items, { productId: products[0]?.id || '', quantity: 1, cost: 0 }])
  }

  const removeItem = (index: number) => {
    setItems(items.filter((_, i) => i !== index))
  }

  const updateItem = (index: number, field: keyof PurchaseItem, value: number | string) => {
    const newItems = [...items]
    // @ts-expect-error - dynamic assignment
    newItems[index][field] = value
    
    // Auto-fill cost if product changed
    if (field === 'productId') {
      const product = products.find(p => p.id === Number(value))
      if (product) newItems[index].cost = product.cost
    }
    setItems(newItems)
  }

  const calculateTotal = () => {
    return items.reduce((sum, item) => sum + (item.cost * item.quantity), 0)
  }

  const handleSubmit = async (formData: FormData) => {
    // Append items as JSON
    formData.append('items', JSON.stringify(items))
    formData.append('total', calculateTotal().toString())
    await createPurchase(formData)
    setIsOpen(false)
    setItems([{ productId: products[0]?.id || '', quantity: 1, cost: 0 }])
    setSupplierId('')
  }

  if (!isOpen) {
    return (
      <button 
        onClick={() => setIsOpen(true)}
        className="bg-blue-600 text-white px-4 py-2 rounded-lg font-medium hover:bg-blue-700 flex items-center gap-2"
      >
        <Plus size={18} /> New Purchase Order
      </button>
    )
  }

  return (
    <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center p-4 z-50">
      <div className="bg-white rounded-xl shadow-xl max-w-2xl w-full max-h-[90vh] overflow-y-auto">
        <div className="p-6 border-b border-gray-100 flex justify-between items-center">
          <h2 className="text-xl font-bold text-gray-800">New Purchase Order</h2>
          <button onClick={() => setIsOpen(false)} className="text-gray-400 hover:text-gray-600">Cancel</button>
        </div>

        <form action={handleSubmit} className="p-6 space-y-6">
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">Supplier</label>
            <select 
              name="supplierId" 
              className="w-full p-2 border rounded-lg" 
              value={supplierId}
              onChange={(e) => setSupplierId(e.target.value)}
              required
            >
              <option value="">Select Supplier...</option>
              {suppliers.map(s => <option key={s.id} value={s.id}>{s.name}</option>)}
            </select>
          </div>

          <div className="space-y-4">
            <div className="flex justify-between items-center">
              <h3 className="font-medium text-gray-700">Order Items</h3>
              <button type="button" onClick={addItem} className="text-sm text-blue-600 hover:text-blue-800 flex items-center gap-1">
                <Plus size={14} /> Add Item
              </button>
            </div>
            
            {items.map((item, index) => (
              <div key={index} className="flex gap-2 items-end bg-gray-50 p-3 rounded-lg">
                <div className="flex-1">
                  <label className="text-xs text-gray-500 block mb-1">Product</label>
                  <select 
                    className="w-full p-2 border rounded text-sm"
                    value={item.productId}
                    onChange={(e) => updateItem(index, 'productId', e.target.value)}
                    required
                  >
                    {products.map(p => <option key={p.id} value={p.id}>{p.name}</option>)}
                  </select>
                </div>
                <div className="w-24">
                  <label className="text-xs text-gray-500 block mb-1">Qty</label>
                  <input 
                    type="number" min="1"
                    className="w-full p-2 border rounded text-sm"
                    value={item.quantity}
                    onChange={(e) => updateItem(index, 'quantity', Number(e.target.value))}
                    required
                  />
                </div>
                <div className="w-32">
                  <label className="text-xs text-gray-500 block mb-1">Unit Cost</label>
                  <input 
                    type="number" step="0.01"
                    className="w-full p-2 border rounded text-sm"
                    value={item.cost}
                    onChange={(e) => updateItem(index, 'cost', Number(e.target.value))}
                    required
                  />
                </div>
                {items.length > 1 && (
                  <button type="button" onClick={() => removeItem(index)} className="p-2 text-red-500 hover:text-red-700">
                    <Trash2 size={18} />
                  </button>
                )}
              </div>
            ))}
          </div>

          <div className="pt-4 border-t flex justify-between items-center">
            <div className="text-lg">
              Total: <span className="font-bold text-gray-900">₱{calculateTotal().toLocaleString()}</span>
            </div>
            <button 
              type="submit" 
              className="bg-green-600 text-white px-6 py-2 rounded-lg font-medium hover:bg-green-700"
            >
              Confirm Purchase
            </button>
          </div>
        </form>
      </div>
    </div>
  )
}
