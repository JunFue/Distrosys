import { createClient } from '@/utils/supabase/server'
import DeliveryForm from './DeliveryForm'

export default async function SalesPage() {
  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) return null

  const { data: profile } = await supabase
    .from('profiles')
    .select('assigned_warehouse_id, role')
    .eq('id', user.id)
    .single()
  
  const currentWarehouseId = profile?.role === 'admin' ? null : profile?.assigned_warehouse_id

  // Fetch Data
  const { data: clients } = await supabase.from('clients').select('*')
  const { data: warehouses } = await supabase.from('warehouses').select('*')
  const { data: products } = await supabase.from('products').select('*')
  const { data: inventory } = await supabase.from('inventory').select('*')

  // Map inventory to products for client-side checking
  const enrichedProducts = products?.map((p: any) => ({
    ...p,
    stocks: warehouses?.reduce((acc: any, w: any) => {
        const item = inventory?.find(i => i.product_id === p.id && i.warehouse_id === w.id)
        acc[w.id] = item?.quantity || 0
        return acc
    }, {})
  }))

  return (
    <div className="space-y-6">
       <DeliveryForm 
         clients={clients || []} 
         products={enrichedProducts || []} 
         warehouses={warehouses || []}
         currentWarehouseId={currentWarehouseId}
       />
    </div>
  )
}
