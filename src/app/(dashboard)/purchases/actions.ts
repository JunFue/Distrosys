'use server'

import { revalidatePath } from 'next/cache'
import { createClient } from '@/utils/supabase/server'

async function checkAdmin() {
  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) throw new Error('Unauthorized')

  const { data: profile } = await supabase
    .from('profiles')
    .select('role')
    .eq('id', user.id)
    .single()
  
  if (profile?.role !== 'admin') throw new Error('Forbidden')
}

export async function createPurchase(formData: FormData) {
  await checkAdmin()
  const supabase = await createClient()
  
  const supplierId = formData.get('supplierId') as string
  const totalAmount = formData.get('total') as string
  const itemsStr = formData.get('items') as string
  const items = JSON.parse(itemsStr)

  // 1. Create Purchase
  const { data: purchase, error: pError } = await supabase
    .from('purchases')
    .insert({
      supplier_id: supplierId,
      total_amount: totalAmount,
      status: 'Received'
    })
    .select()
    .single()

  if (pError || !purchase) throw new Error('Failed to create purchase record')

  // 2. Process Items
  for (const item of items) {
    // a. Add Purchase Item
    await supabase.from('purchase_items').insert({
      purchase_id: purchase.id,
      product_id: item.productId,
      quantity: item.quantity,
      cost_price: item.cost
    })

    // b. Update Inventory (Main Warehouse)
    const { data: currentInv } = await supabase
      .from('inventory')
      .select('quantity')
      .eq('product_id', item.productId)
      .eq('warehouse_id', 'main')
      .single()
    
    const newQty = (currentInv?.quantity || 0) + item.quantity

    await supabase.from('inventory').upsert({
      product_id: item.productId,
      warehouse_id: 'main',
      quantity: newQty
    }, { onConflict: 'product_id, warehouse_id' })

    // c. Update Product Cost (Last Purchase Price)
    if (item.cost > 0) {
      await supabase
        .from('products')
        .update({ cost: item.cost })
        .eq('id', item.productId)
    }
  }

  revalidatePath('/purchases')
  revalidatePath('/inventory')
  revalidatePath('/')
}
