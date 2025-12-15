'use server'

import { createClient } from '@/lib/supabase/server'
import { revalidatePath } from 'next/cache'

export async function updateCommissionStatus(id: string, status: 'pending' | 'approved' | 'paid') {
  const supabase = await createClient()
  
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) throw new Error('Unauthorized')

  // Check if user is admin
  const { data: profile } = await supabase
    .from('profiles')
    .select('role')
    .eq('id', user.id)
    .single<{ role: 'admin' | 'sales' }>()

  if (!profile || profile.role !== 'admin') throw new Error('Unauthorized')

  const { error } = await (supabase.from('commissions') as any)
    .update({ status })
    .eq('id', id)
  
  if (error) throw error
  
  revalidatePath('/commissions')
  revalidatePath('/dashboard')
}

