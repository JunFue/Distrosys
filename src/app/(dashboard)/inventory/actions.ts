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

export async function initiateTransfer(formData: FormData) {
  await checkAdmin()
  const supabase = await createClient()
  
  const productId = Number(formData.get('productId'))
  const fromWarehouse = formData.get('fromWarehouse') as string
  const toWarehouse = formData.get('toWarehouse') as string
  const quantity = Number(formData.get('quantity'))

  if (quantity <= 0) throw new Error('Invalid quantity')

  // 1. Check & Deduct Stock from Source
  const { data: sourceInv, error: invError } = await supabase
    .from('inventory')
    .select('quantity')
    .eq('product_id', productId)
    .eq('warehouse_id', fromWarehouse)
    .single()

  if (invError || !sourceInv || sourceInv.quantity < quantity) {
    throw new Error('Insufficient stock in source warehouse')
  }

  const { error: updateError } = await supabase
    .from('inventory')
    .update({ quantity: sourceInv.quantity - quantity })
    .eq('product_id', productId)
    .eq('warehouse_id', fromWarehouse)

  if (updateError) throw new Error('Failed to update inventory')

  // 2. Create Transfer Record
  const { error: transferError } = await supabase
    .from('transfers')
    .insert({
      product_id: productId,
      from_warehouse_id: fromWarehouse,
      to_warehouse_id: toWarehouse,
      quantity,
      status: 'Pending'
    })

  if (transferError) {
    // Rollback inventory deduction (Optimistic rollback attempt)
    await supabase
      .from('inventory')
      .update({ quantity: sourceInv.quantity }) // revert to original
      .eq('product_id', productId)
      .eq('warehouse_id', fromWarehouse)
    throw new Error('Failed to create transfer record')
  }

  revalidatePath('/inventory')
}

export async function confirmTransfer(formData: FormData) {
  const supabase = await createClient()
  const transferId = Number(formData.get('transferId'))

  // 1. Check Transfer Existence
  const { data: transfer, error: tError } = await supabase
    .from('transfers')
    .select('*')
    .eq('id', transferId)
    .single()
  
  if (tError || !transfer || transfer.status !== 'Pending') {
    throw new Error('Invalid transfer request')
  }

  // 2. Check User Permissions (Must be recipient staff or Admin)
  const { data: { user } } = await supabase.auth.getUser()
  const { data: profile } = await supabase.from('profiles').select('role, assigned_warehouse_id').eq('id', user?.id).single()
  
  if (profile?.role !== 'admin' && profile?.assigned_warehouse_id !== transfer.to_warehouse_id) {
    throw new Error('Unauthorized to receive this transfer')
  }

  // 3. Mark Completed
  const { error: updateTError } = await supabase
    .from('transfers')
    .update({ status: 'Completed' })
    .eq('id', transferId)

  if (updateTError) throw new Error('Failed to update transfer status')

  // 4. Add to Destination Inventory
  // Check if destination record exists
  const { data: destInv } = await supabase
    .from('inventory')
    .select('quantity')
    .eq('product_id', transfer.product_id)
    .eq('warehouse_id', transfer.to_warehouse_id)
    .single()

  const currentQty = destInv?.quantity || 0
  const { error: upsertError } = await supabase
    .from('inventory')
    .upsert({
      product_id: transfer.product_id,
      warehouse_id: transfer.to_warehouse_id,
      quantity: currentQty + transfer.quantity
    }, { onConflict: 'product_id, warehouse_id' })

  if (upsertError) {
    // Rollback transfer status
    await supabase.from('transfers').update({ status: 'Pending' }).eq('id', transferId)
    throw new Error('Failed to update destination inventory')
  }

  revalidatePath('/inventory')
}
