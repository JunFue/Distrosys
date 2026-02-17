import { createClient } from '@/utils/supabase/server'
import { markAsPaid } from './actions'
import { DollarSign, CheckCircle } from 'lucide-react'

function formatCurrency(amount: number) {
  return new Intl.NumberFormat('en-PH', { style: 'currency', currency: 'PHP' }).format(amount)
}

function formatDate(date: string) {
  return new Date(date).toLocaleDateString()
}

export default async function CollectionsPage() {
  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) return null

  // Fetch Pending Transactions
  const { data: transactions } = await supabase
    .from('transactions')
    .select(`
      *,
      clients (name)
    `)
    .eq('status', 'Pending')
    .order('due_date', { ascending: true })

  return (
    <div className="space-y-6">
       <div className="bg-white rounded-xl shadow-sm border border-gray-100 overflow-hidden">
         <div className="p-6 border-b border-gray-100 flex items-center gap-2">
           <DollarSign className="text-blue-600" />
           <h2 className="text-xl font-bold text-gray-800">Accounts Receivable</h2>
         </div>
         <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead className="bg-gray-50 text-gray-600 font-medium">
                <tr>
                  <th className="p-4">Date</th>
                  <th className="p-4">Pharmacy</th>
                  <th className="p-4">Due Date</th>
                  <th className="p-4">Amount</th>
                  <th className="p-4">Action</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-100">
                {transactions?.length === 0 ? (
                  <tr><td colSpan={5} className="p-6 text-center text-gray-400">No pending collections</td></tr>
                ) : (
                  transactions?.map((t: any) => (
                    <tr key={t.id} className="hover:bg-gray-50">
                      <td className="p-4 text-gray-500">{formatDate(t.created_at)}</td>
                      <td className="p-4 font-medium">{t.clients?.name}</td>
                      <td className="p-4 font-bold text-gray-700">{formatDate(t.due_date)}</td>
                      <td className="p-4 font-bold text-gray-900">{formatCurrency(t.total_amount)}</td>
                      <td className="p-4">
                        <form action={markAsPaid.bind(null, t.id)}>
                          <button className="flex items-center gap-1 bg-green-600 text-white px-3 py-1 rounded-full text-xs hover:bg-green-700">
                             <CheckCircle size={14} /> Collect
                          </button>
                        </form>
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
        </div>
      </div>
    </div>
  )
}
