import { createClient } from '@/utils/supabase/server'
import { 
  Building2, 
  Clock, 
  TrendingUp, 
  ShoppingBag, 
  AlertCircle 
} from 'lucide-react'
import StatCard from '@/components/dashboard/StatCard'

function formatCurrency(amount: number) {
  return new Intl.NumberFormat('en-PH', { style: 'currency', currency: 'PHP' }).format(amount)
}

export default async function DashboardPage() {
  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) return null

  // Fetch Profile for Role
  const { data: profile } = await supabase
    .from('profiles')
    .select('role')
    .eq('id', user.id)
    .single()
  
  const isAdmin = profile?.role === 'admin'

  // 1. Transactions Stats
  const { data: pendingTransactions } = await supabase
    .from('transactions')
    .select('total_amount, status')
    .eq('status', 'Pending')
  
  const totalReceivables = pendingTransactions?.reduce((sum, t) => sum + Number(t.total_amount), 0) || 0

  const today = new Date().toISOString().split('T')[0]
  const { data: todayTransactions } = await supabase
    .from('transactions')
    .select('total_amount, created_at')
    .gte('created_at', today) // Simplification, ideally use timezone aware check

  const totalSalesToday = todayTransactions?.reduce((sum, t) => sum + Number(t.total_amount), 0) || 0

  // 2. Expenses (Admin Only)
  let totalExpenses = 0
  if (isAdmin) {
    const { data: expenses } = await supabase.from('purchases').select('total_amount')
    totalExpenses = expenses?.reduce((sum, p) => sum + Number(p.total_amount), 0) || 0
  }

  // 3. Inventory Stats
  const { data: products } = await supabase.from('products').select('id, name, sku, min_level')
  const { data: inventory } = await supabase.from('inventory').select('product_id, warehouse_id, quantity')
  const { data: warehouses } = await supabase.from('warehouses').select('*')

  // Calculate Product Stocks
  let lowStockCount = 0
  const productStocks = products?.map(p => {
    const pInventory = inventory?.filter(i => i.product_id === p.id)
    const totalStock = pInventory?.reduce((sum, i) => sum + i.quantity, 0) || 0
    if (totalStock <= p.min_level) lowStockCount++
    return { ...p, totalStock, stocks: pInventory }
  }) || []

  return (
    <div className="space-y-6">
      <div className="grid grid-cols-1 md:grid-cols-4 gap-6">
        <StatCard 
          title="Accounts Receivable" 
          value={formatCurrency(totalReceivables)} 
          icon={Clock} 
          trend="Pending collections"
          trendColor="text-yellow-600"
        />
        <StatCard 
          title="Sales Today" 
          value={formatCurrency(totalSalesToday)} 
          icon={TrendingUp}
          trend="Daily performance"
          trendColor="text-green-600"
        />
        {isAdmin && (
          <StatCard 
            title="Total Expenses" 
            value={formatCurrency(totalExpenses)} 
            icon={ShoppingBag}
            trend="Lifetime purchases"
            trendColor="text-blue-600"
          />
        )}
        <StatCard 
          title="Low Stock Alerts" 
          value={lowStockCount} 
          icon={AlertCircle}
          trend={lowStockCount > 0 ? "Action needed" : "Inventory healthy"}
          trendColor={lowStockCount > 0 ? "text-red-600" : "text-green-600"}
        />
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Warehouse Overview Widget */}
        <div className="bg-white p-6 rounded-xl shadow-sm border border-gray-100">
           <h3 className="font-bold text-gray-800 mb-4">Stock Distribution Overview</h3>
           <div className="space-y-4">
             {warehouses?.map(w => {
               // Calculate total items in this warehouse
               const warehouseTotalItems = inventory?.filter(i => i.warehouse_id === w.id).reduce((acc, i) => acc + i.quantity, 0) || 0
               return (
                 <div key={w.id} className="flex items-center justify-between p-3 bg-gray-50 rounded-lg">
                    <div className="flex items-center gap-3">
                       <div className={`p-2 rounded-lg ${w.id === 'main' ? 'bg-blue-100 text-blue-600' : 'bg-orange-100 text-orange-600'}`}>
                         <Building2 size={18} />
                       </div>
                       <div>
                         <p className="font-medium text-gray-900">{w.name}</p>
                         <p className="text-xs text-gray-500">{w.type}</p>
                       </div>
                    </div>
                    <div className="text-right">
                       <p className="font-bold text-gray-800">{warehouseTotalItems}</p>
                       <p className="text-xs text-gray-500">Total Items</p>
                    </div>
                 </div>
               )
             })}
           </div>
        </div>

        <div className="bg-white p-6 rounded-xl shadow-sm border border-gray-100">
          <h3 className="font-bold text-gray-800 mb-4">Inventory Watchlist</h3>
          <ul className="space-y-3">
            {productStocks.filter(p => p.totalStock < p.min_level + 20).map(p => (
              <li key={p.id} className="flex justify-between items-center p-3 bg-gray-50 rounded-lg">
                <div>
                  <p className="font-medium text-gray-800">{p.name}</p>
                  <p className="text-xs text-gray-500">SKU: {p.sku}</p>
                </div>
                <div className={`text-sm font-bold ${p.totalStock <= p.min_level ? 'text-red-600' : 'text-yellow-600'}`}>
                  {p.totalStock} units total
                </div>
              </li>
            ))}
          </ul>
        </div>
      </div>
    </div>
  )
}
