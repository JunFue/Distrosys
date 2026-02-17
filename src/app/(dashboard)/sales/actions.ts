'use server'

import { revalidatePath } from 'next/cache'
import { createClient } from '@/utils/supabase/server'

export async function createTransaction(formData: FormData) {
  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) throw new Error('Unauthorized')

  const { data: profile } = await supabase
    .from('profiles')
    .select('role, assigned_warehouse_id')
    .eq('id', user.id)
    .single()

  const itemsStr = formData.get('items') as string
  const items = JSON.parse(itemsStr)
  const sourceWarehouse = formData.get('sourceWarehouse') as string
  const clientId = formData.get('clientId') as string
  const term = formData.get('term') as string
  const total = formData.get('total') as string
  const dueDate = formData.get('dueDate') as string

  // 1. Warehouse Validation
  if (profile?.role !== 'admin' && profile?.assigned_warehouse_id) {
    if (sourceWarehouse !== profile.assigned_warehouse_id) {
        throw new Error('You can only dispatch from your assigned warehouse')
    }
  }

  // 2. Stock Validation (Again, for safety)
  for (const item of items) {
    const { data: inv } = await supabase
      .from('inventory')
      .select('quantity')
      .eq('product_id', item.productId)
      .eq('warehouse_id', sourceWarehouse)
      .single()
    
    const needed = item.quantity + (item.freeQty || 0)
    if (!inv || inv.quantity < needed) {
      throw new Error(`Insufficient stock for product ID ${item.productId}`)
    }
  }

  // 3. Create Transaction
  const status = term === 'COD' ? 'Paid' : 'Pending'
  
  const { data: transaction, error: tError } = await supabase
    .from('transactions')
    .insert({
      client_id: clientId,
      total_amount: total,
      payment_term: term,
      status: status,
      due_date: dueDate,
      source_warehouse_id: sourceWarehouse
    })
    .select()
    .single()

  if (tError || !transaction) throw new Error('Failed to create transaction')

  // 4. Process Items & Deduct Stock
  for (const item of items) {
    // a. Add Transaction Item
    await supabase.from('transaction_items').insert({
      transaction_id: transaction.id,
      product_id: item.productId,
      quantity: item.quantity,
      price_at_sale: item.price,
      free_qty: item.freeQty
    })

    // b. Deduct Stock
    const { data: currentInv } = await supabase
      .from('inventory')
      .select('quantity')
      .eq('product_id', item.productId)
      .eq('warehouse_id', sourceWarehouse)
      .single()
    
    // We already checked stock, but good to be safe against race conditions (optimistic)
    const newQty = (currentInv?.quantity || 0) - (item.quantity + (item.freeQty || 0))
    
    await supabase.from('inventory').update({ quantity: newQty })
      .eq('product_id', item.productId)
      .eq('warehouse_id', sourceWarehouse)
  }

  revalidatePath('/')
  revalidatePath('/inventory')
  revalidatePath('/sales')
  revalidatePath('/collections')
}
