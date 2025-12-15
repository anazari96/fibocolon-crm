'use server'

import { createClient } from '@/lib/supabase/server'
import { revalidatePath } from 'next/cache'

export async function createDeal(formData: FormData) {
  const supabase = await createClient()
  
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) throw new Error('Unauthorized')

  const leadId = formData.get('lead_id') as string
  
  // Get lead to ensure ownership
  const { data: lead } = await supabase
    .from('leads')
    .select('owner_id')
    .eq('id', leadId)
    .single<{ owner_id: string }>()

  if (!lead) throw new Error('Lead not found')

  const dealData = {
    lead_id: leadId,
    owner_id: lead.owner_id,
    stage: 'proposal' as const,
    expected_amount: formData.get('expected_amount') ? parseFloat(formData.get('expected_amount') as string) : null,
  }

  const { error } = await (supabase.from('deals') as any).insert(dealData)
  
  if (error) throw error
  
  revalidatePath('/deals')
  revalidatePath(`/leads/${leadId}`)
  revalidatePath('/dashboard')
}

export async function updateDeal(id: string, formData: FormData) {
  const supabase = await createClient()
  
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) throw new Error('Unauthorized')

  const updateData: any = {}
  const stage = formData.get('stage')
  const expected_amount = formData.get('expected_amount')
  const closed_amount = formData.get('closed_amount')
  const close_date = formData.get('close_date')

  if (stage) updateData.stage = stage
  if (expected_amount !== null) updateData.expected_amount = expected_amount ? parseFloat(expected_amount as string) : null
  if (closed_amount !== null) updateData.closed_amount = closed_amount ? parseFloat(closed_amount as string) : null
  if (close_date) updateData.close_date = close_date || null
  if (stage === 'closed_won' || stage === 'closed_lost') {
    updateData.close_date = close_date || new Date().toISOString().split('T')[0]
  }

  const { error } = await (supabase.from('deals') as any)
    .update(updateData)
    .eq('id', id)
  
  if (error) throw error
  
  revalidatePath('/deals')
  revalidatePath(`/deals/${id}`)
  revalidatePath('/commissions')
  revalidatePath('/dashboard')
}

