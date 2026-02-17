import { createClient } from '@/utils/supabase/server'
import { initiateTransfer, confirmTransfer } from './actions'
import { ArrowLeftRight, Truck, ClipboardCheck } from 'lucide-react'

// Helper for formatting date
function formatDate(date: string) {
  return new Date(date).toLocaleDateString()
}

export default async function InventoryPage() {
  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) return null

  const { data: profile } = await supabase
    .from('profiles')
    .select('*')
    .eq('id', user.id)
    .single()
  
  const isAdmin = profile?.role === 'admin'
  const userWarehouse = profile?.assigned_warehouse_id

  // Data Fetching
  const { data: products } = await supabase.from('products').select('*')
  const { data: warehouses } = await supabase.from('warehouses').select('*')
  const { data: inventory } = await supabase.from('inventory').select('*')
  
  // Pending Transfers
  let transfersQuery = supabase
    .from('transfers')
    .select(`
      *,
      products (name),
      from_warehouse:from_warehouse_id (name),
      to_warehouse:to_warehouse_id (name)
    `)
    .eq('status', 'Pending')

  if (!isAdmin && userWarehouse) {
    // Staff sees transfers where they are sender or receiver
    // But for "Incoming Shipments", mainly receiver is relevant for action
    transfersQuery = transfersQuery.or(`from_warehouse_id.eq.${userWarehouse},to_warehouse_id.eq.${userWarehouse}`)
  }

  const { data: transfers } = await transfersQuery

  // Group inventory by product
  const productStocks = products?.map(p => ({
    ...p,
    stocks: warehouses?.reduce((acc: any, w: any) => {
      const item = inventory?.find(i => i.product_id === p.id && i.warehouse_id === w.id)
      acc[w.id] = item?.quantity || 0
      return acc
    }, {})
  }))

  return (
    <div className="space-y-6">
      
      {/* Pending Transfers Section */}
      {transfers && transfers.length > 0 && (
        <div className="bg-orange-50 p-6 rounded-xl border border-orange-200">
          <h3 className="font-bold text-orange-900 mb-4 flex items-center gap-2">
            <Truck size={20} /> Incoming / Pending Transfers
          </h3>
          <div className="overflow-x-auto bg-white rounded-lg shadow-sm">
            <table className="w-full text-left text-sm">
              <thead className="bg-orange-100 text-orange-800">
                <tr>
                  <th className="p-3">Date</th>
                  <th className="p-3">Product</th>
                  <th className="p-3">From</th>
                  <th className="p-3">To</th>
                  <th className="p-3">Qty</th>
                  <th className="p-3">Action</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-orange-100">
                {transfers.map((t: any) => (
                  <tr key={t.id}>
                    <td className="p-3">{formatDate(t.created_at)}</td>
                    <td className="p-3 font-medium">{t.products?.name}</td>
                    <td className="p-3 uppercase text-xs font-bold text-gray-500">{t.from_warehouse?.name}</td>
                    <td className="p-3 uppercase text-xs font-bold text-blue-600">{t.to_warehouse?.name}</td>
                    <td className="p-3 font-bold">{t.quantity}</td>
                    <td className="p-3">
                      {/* Only show Receive button if user is receiver or Admin */}
                      {(isAdmin || userWarehouse === t.to_warehouse_id) && (
                        <form action={confirmTransfer}>
                          <input type="hidden" name="transferId" value={t.id} />
                          <button className="flex items-center gap-1 bg-green-600 text-white px-3 py-1 rounded text-xs hover:bg-green-700">
                            <ClipboardCheck size={14} /> Receive
                          </button>
                        </form>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* Transfer Initiator (Admin Only) */}
      {isAdmin && (
        <div className="bg-white p-6 rounded-xl shadow-sm border border-blue-100">
          <h3 className="text-lg font-bold text-blue-900 flex items-center gap-2 mb-4">
            <ArrowLeftRight size={20} /> Initiate Stock Transfer
          </h3>
          <form action={initiateTransfer} className="grid grid-cols-1 md:grid-cols-4 gap-4 items-end">
            <div className="md:col-span-1">
              <label className="block text-xs font-medium text-gray-500 mb-1">Product</label>
              <select name="productId" className="w-full p-2 border rounded-lg text-sm" required>
                {productStocks?.map((p: any) => (
                   <option key={p.id} value={p.id}>{p.name} (Main: {p.stocks['main'] || 0})</option>
                ))}
              </select>
            </div>
            <div className="md:col-span-1">
              <label className="block text-xs font-medium text-gray-500 mb-1">From</label>
              <select name="fromWarehouse" className="w-full p-2 border rounded-lg text-sm" defaultValue="main">
                 {warehouses?.map((w: any) => <option key={w.id} value={w.id}>{w.name}</option>)}
              </select>
            </div>
            <div className="md:col-span-1">
              <label className="block text-xs font-medium text-gray-500 mb-1">To</label>
              <select name="toWarehouse" className="w-full p-2 border rounded-lg text-sm" required>
                 {warehouses?.filter((w: any) => w.id !== 'main').map((w: any) => (
                   <option key={w.id} value={w.id}>{w.name}</option>
                 ))}
              </select>
            </div>
            <div className="md:col-span-1 flex gap-2">
              <div className="flex-1">
                 <label className="block text-xs font-medium text-gray-500 mb-1">Qty</label>
                 <input type="number" name="quantity" min="1" className="w-full p-2 border rounded-lg text-sm" required />
              </div>
              <button className="bg-blue-600 text-white px-4 py-2 rounded-lg text-sm font-medium hover:bg-blue-700 mt-auto">
                Transfer
              </button>
            </div>
          </form>
        </div>
      )}

      {/* Inventory Table */}
      <div className="bg-white rounded-xl shadow-sm border border-gray-100 overflow-hidden">
        <div className="p-6 border-b border-gray-100">
          <h2 className="text-xl font-bold text-gray-800">Warehouse Inventory</h2>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-left text-sm">
            <thead className="bg-gray-50 text-gray-600 font-medium">
              <tr>
                <th className="p-4">Product Name</th>
                <th className="p-4 text-center border-l border-r">TOTAL</th>
                {warehouses?.map((w: any) => (
                   <th key={w.id} className="p-4 text-center">{w.name}</th>
                ))}
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-100">
              {productStocks?.map((p: any) => {
                const total = Object.values(p.stocks).reduce((a: any, b: any) => a + b, 0)
                return (
                  <tr key={p.id} className="hover:bg-gray-50">
                    <td className="p-4">
                      <p className="font-medium text-gray-900">{p.name}</p>
                      <p className="text-xs text-gray-500">{p.sku}</p>
                    </td>
                    <td className="p-4 text-center font-bold border-l border-r text-gray-900">
                      {total as number}
                    </td>
                    {warehouses?.map((w: any) => (
                      <td key={w.id} className={`p-4 text-center ${w.id === 'main' ? 'text-blue-600 font-medium' : 'text-gray-600'}`}>
                        {p.stocks[w.id] || 0}
                      </td>
                    ))}
                  </tr>
                )
              })}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  )
}
