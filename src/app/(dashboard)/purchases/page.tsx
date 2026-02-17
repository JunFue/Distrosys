import { createClient } from '@/utils/supabase/server'
import { Plus } from 'lucide-react'
import PurchaseForm from './PurchaseForm'

function formatCurrency(amount: number) {
  return new Intl.NumberFormat('en-PH', { style: 'currency', currency: 'PHP' }).format(amount)
}

function formatDate(date: string) {
  return new Date(date).toLocaleDateString()
}

export default async function PurchasesPage() {
  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) return null

  const { data: profile } = await supabase
    .from('profiles')
    .select('role')
    .eq('id', user.id)
    .single()
  
  if (profile?.role !== 'admin') {
    return (
      <div className="p-4 text-center">
        <h2 className="text-xl font-bold text-red-600">Access Denied</h2>
        <p>Only administrators can access purchases.</p>
      </div>
    )
  }

  // Fetch Data
  const { data: purchases } = await supabase
    .from('purchases')
    .select(`
      *,
      suppliers (name),
      purchase_items (quantity)
    `)
    .order('created_at', { ascending: false })

  const { data: suppliers } = await supabase.from('suppliers').select('*')
  const { data: products } = await supabase.from('products').select('*')

  return (
    <div className="space-y-6">
      <div className="bg-white rounded-xl shadow-sm border border-gray-100 overflow-hidden">
        <div className="p-6 border-b border-gray-100 flex justify-between items-center">
          <div>
            <h2 className="text-xl font-bold text-gray-800">Purchase History</h2>
            <p className="text-sm text-gray-500">Incoming stock adds to Main Storage</p>
          </div>
          <PurchaseForm suppliers={suppliers || []} products={products || []} />
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left text-sm">
            <thead className="bg-gray-50 text-gray-600 font-medium">
              <tr>
                <th className="p-4">Date</th>
                <th className="p-4">Supplier</th>
                <th className="p-4">Items</th>
                <th className="p-4">Total Cost</th>
                <th className="p-4">Status</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-100">
              {purchases?.map((p: any) => (
                <tr key={p.id} className="hover:bg-gray-50">
                  <td className="p-4 text-gray-500">{formatDate(p.created_at)}</td>
                  <td className="p-4 font-medium">{p.suppliers?.name}</td>
                  <td className="p-4 text-gray-500">{p.purchase_items?.length || 0} items</td>
                  <td className="p-4 font-bold text-gray-900">{formatCurrency(p.total_amount)}</td>
                  <td className="p-4">
                    <span className="px-2 py-1 rounded-full text-xs font-medium bg-green-100 text-green-800">
                      {p.status}
                    </span>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  )
}
