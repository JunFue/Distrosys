'use client'

import { useState } from 'react'
import { Plus, Trash2, Truck, Building2, AlertCircle } from 'lucide-react'
import { createTransaction } from './actions'

interface DeliveryItem {
  productId: number | string
  quantity: number
  price: number
  freeQty: number
}

interface Client {
  id: number
  name: string
  default_term: string
}

interface Product {
  id: number
  name: string
  price: number
  stocks?: Record<string, number>
}

interface Warehouse {
  id: string
  name: string
  type: string
}

interface DeliveryFormProps {
  clients: Client[]
  products: Product[]
  warehouses: Warehouse[]
  currentWarehouseId?: string | null
}

export default function DeliveryForm({ clients, products, warehouses, currentWarehouseId }: DeliveryFormProps) {
  const [selectedWarehouse, setSelectedWarehouse] = useState(currentWarehouseId || 'main')
  const [selectedClient, setSelectedClient] = useState('')
  const [term, setTerm] = useState('COD')
  const [items, setItems] = useState<DeliveryItem[]>([{ productId: products[0]?.id || '', quantity: 1, price: products[0]?.price || 0, freeQty: 0 }])
  const [loading, setLoading] = useState(false)

  const paymentTerms = [
    { id: 'COD', name: 'Cash on Delivery', days: 0 },
    { id: '30_days', name: '30 Days Term', days: 30 },
  ]

  const addItem = () => {
    setItems([...items, { productId: products[0]?.id || '', quantity: 1, price: products[0]?.price || 0, freeQty: 0 }])
  }

  const removeItem = (index: number) => {
    setItems(items.filter((_, i) => i !== index))
  }

  const updateItem = (index: number, field: keyof DeliveryItem, value: number | string) => {
    const newItems = [...items]
    // @ts-expect-error - dynamic assignment
    newItems[index][field] = value
    
    // Auto-fill price
    if (field === 'productId') {
      const product = products.find(p => p.id === Number(value))
      if (product) newItems[index].price = product.price
    }
    // Auto-calc free qty logic (e.g. 1 per 20)
    if (field === 'quantity') {
      const qty = Number(value)
      newItems[index].freeQty = Math.floor(qty / 20)
    }
    setItems(newItems)
  }

  const calculateTotal = () => {
    return items.reduce((sum, item) => sum + (item.price * item.quantity), 0)
  }

  // Validation
  const isValid = selectedClient && selectedWarehouse && items.every(item => {
    const product = products.find(p => p.id === Number(item.productId))
    const stockInLoc = product?.stocks?.[selectedWarehouse] || 0
    const totalNeeded = item.quantity + (item.freeQty || 0)
    return product && totalNeeded <= stockInLoc && item.quantity > 0
  })

  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const handleSubmit = async (formData: FormData) => {
    setLoading(true)
    formData.append('items', JSON.stringify(items))
    formData.append('total', calculateTotal().toString())
    formData.append('term', term)
    // Calculate Due Date
    const days = paymentTerms.find(t => t.id === term)?.days || 0
    const dueDate = days > 0 
      ? new Date(Date.now() + days * 24 * 60 * 60 * 1000).toISOString().split('T')[0]
      : new Date().toISOString().split('T')[0]
    formData.append('dueDate', dueDate)
    
    try {
      await createTransaction(formData)
      // Reset form
      setItems([{ productId: products[0]?.id || '', quantity: 1, price: products[0]?.price || 0, freeQty: 0 }])
      setSelectedClient('')
      alert('Delivery recorded!')
    } catch (e: unknown) {
      if (e instanceof Error) {
        alert(e.message)
      } else {
        alert('An unexpected error occurred')
      }
    } finally {
      setLoading(false)
    }
  }

  return (
    <div className="max-w-4xl mx-auto bg-white rounded-xl shadow-lg border border-gray-200 overflow-hidden">
      <div className="bg-blue-600 p-6 text-white">
        <h2 className="text-xl font-bold flex items-center gap-2">
          <Truck /> New Delivery Log
        </h2>
        <p className="opacity-90 text-sm mt-1">Record sales from specific staging warehouses</p>
      </div>

      <form action={handleSubmit} className="p-6 space-y-6">
        {/* Warehouse Selection */}
        <div className="bg-yellow-50 border border-yellow-200 p-4 rounded-lg">
          <label className="text-sm font-bold text-yellow-800 mb-2 flex items-center gap-2">
            <Building2 size={16} /> Dispatching From (Source Warehouse)
          </label>
          <select 
            name="sourceWarehouse"
            className="w-full p-2 border border-yellow-300 rounded-lg bg-white"
            value={selectedWarehouse}
            onChange={(e) => setSelectedWarehouse(e.target.value)}
            disabled={!!currentWarehouseId}
          >
            {warehouses.map(w => (
              <option key={w.id} value={w.id}>{w.name} ({w.type})</option>
            ))}
          </select>
          {currentWarehouseId && (
            <p className="text-xs text-yellow-700 mt-1">* You are restricted to your assigned station.</p>
          )}
        </div>

        {/* Client & Term */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">Select Pharmacy</label>
            <select 
              name="clientId"
              className="w-full p-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 outline-none"
              value={selectedClient}
              onChange={(e) => {
                  setSelectedClient(e.target.value)
                  const client = clients.find(c => c.id === Number(e.target.value))
                  if(client) {
                     const termExists = paymentTerms.find(t => t.id === client.default_term)
                     setTerm(termExists ? client.default_term : 'COD')
                  }
              }}
              required
            >
              <option value="">-- Choose Client --</option>
              {clients.map(c => <option key={c.id} value={c.id}>{c.name}</option>)}
            </select>
          </div>
          
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">Payment Term</label>
            <div className="flex bg-gray-100 rounded-lg p-1 gap-1 overflow-x-auto">
              {paymentTerms.map(t => (
                <button 
                  key={t.id} type="button"
                  className={`flex-1 py-1 px-2 text-sm rounded-md transition-colors whitespace-nowrap ${term === t.id ? 'bg-white shadow text-blue-700 font-bold' : 'text-gray-500'}`}
                  onClick={() => setTerm(t.id)}
                >
                  {t.name}
                </button>
              ))}
            </div>
          </div>
        </div>

        {/* Items */}
        <div className="space-y-4">
          <div className="flex justify-between items-center border-b pb-2">
            <h3 className="font-bold text-gray-700">Order Items</h3>
            <button type="button" onClick={addItem} className="text-xs py-1 bg-gray-100 px-2 rounded hover:bg-gray-200 flex items-center gap-1">
              <Plus size={14} /> Add Item
            </button>
          </div>

          {items.map((item, index) => {
            const product = products.find(p => p.id == item.productId)
            const stockInLoc = product?.stocks?.[selectedWarehouse] || 0
            const totalNeeded = item.quantity + (item.freeQty || 0)
            const isStockError = totalNeeded > stockInLoc

            return (
              <div key={index} className="flex flex-col gap-3 bg-gray-50 p-4 rounded-lg border border-gray-100 relative">
                <div className="flex flex-col md:flex-row gap-4 items-end md:items-center">
                  <div className="grow w-full md:w-auto">
                    <label className="block text-xs font-medium text-gray-500 mb-1">Product</label>
                    <select 
                      className="w-full p-2 border rounded bg-white text-sm"
                      value={item.productId}
                      onChange={(e) => updateItem(index, 'productId', e.target.value)}
                    >
                      {products.map(p => {
                         const stock = p.stocks?.[selectedWarehouse] || 0
                         return <option key={p.id} value={p.id} disabled={stock === 0}>{p.name} (Avail: {stock})</option>
                      })}
                    </select>
                  </div>

                  <div className="w-24">
                    <label className="block text-xs font-medium text-gray-500 mb-1">Qty</label>
                    <input 
                      type="number" min="1"
                      className="w-full p-2 border rounded text-sm"
                      value={item.quantity}
                      onChange={(e) => updateItem(index, 'quantity', Number(e.target.value))}
                    />
                  </div>

                  <div className="w-28">
                     <label className="block text-xs font-medium text-gray-500 mb-1">Unit Price</label>
                     <input 
                      type="number" className="w-full p-2 border rounded text-sm bg-yellow-50"
                      value={item.price}
                      onChange={(e) => updateItem(index, 'price', Number(e.target.value))}
                     />
                  </div>

                  <div className="w-24">
                     <label className="block text-xs font-medium text-green-600 mb-1">Free</label>
                     <input 
                       type="number" min="0"
                       className="w-full p-2 border border-green-200 rounded text-sm bg-green-50"
                       value={item.freeQty}
                       onChange={(e) => updateItem(index, 'freeQty', Number(e.target.value))}
                     />
                  </div>

                  {items.length > 1 && (
                    <button type="button" onClick={() => removeItem(index)} className="mb-1 text-red-400 p-2"><Trash2 size={16}/></button>
                  )}
                </div>
                
                {isStockError && (
                  <div className="text-xs text-red-600 font-bold flex items-center gap-1 mt-1">
                    <AlertCircle size={12}/> Not enough stock! (Avail: {stockInLoc})
                  </div>
                )}
              </div>
            )
          })}
        </div>
        
        <div className="flex flex-col items-end border-t pt-4 gap-2">
            <div className="flex justify-between w-full md:w-1/2 text-lg">
              <span className="text-gray-500">Total Amount:</span>
              <span className="font-bold text-blue-800">₱{calculateTotal().toLocaleString()}</span>
            </div>
            <button 
              type="submit"
              className="w-full md:w-1/3 mt-4 py-3 bg-blue-600 text-white rounded-lg font-medium hover:bg-blue-700 disabled:bg-blue-300" 
              disabled={!isValid || loading}
            >
              {loading ? 'Processing...' : 'Confirm Delivery'}
            </button>
        </div>
      </form>
    </div>
  )
}
