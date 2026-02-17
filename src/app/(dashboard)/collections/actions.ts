'use server'

import { revalidatePath } from 'next/cache'
import { createClient } from '@/utils/supabase/server'

export async function markAsPaid(transactionId: number) {
  const supabase = await createClient()
  const { error } = await supabase
    .from('transactions')
    .update({ status: 'Paid' })
    .eq('id', transactionId)

  if (error) throw new Error('Failed to update payment status')

  revalidatePath('/collections')
  revalidatePath('/')
}
