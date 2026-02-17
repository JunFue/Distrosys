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

export async function addWarehouse(formData: FormData) {
  await checkAdmin()
  const supabase = await createClient()
  const name = formData.get('name') as string
  const type = formData.get('type') as string
  
  const id = name.toLowerCase().replace(/\s+/g, '_')
  
  await supabase.from('warehouses').insert({ id, name, type })
  revalidatePath('/settings')
}

export async function deleteWarehouse(id: string) {
  await checkAdmin()
  const supabase = await createClient()
  await supabase.from('warehouses').delete().eq('id', id)
  revalidatePath('/settings')
}

export async function inviteStaff(formData: FormData) {
  await checkAdmin()
  const supabase = await createClient()
  const email = formData.get('email') as string
  const role = 'staff'
  const warehouseId = formData.get('warehouseId') as string
  
  await supabase.from('user_invites').upsert({ 
    email, 
    role, 
    assigned_warehouse_id: warehouseId 
  })
  revalidatePath('/settings')
}

export async function deleteInvite(email: string) {
  await checkAdmin()
  const supabase = await createClient()
  await supabase.from('user_invites').delete().eq('email', email)
  revalidatePath('/settings')
}
