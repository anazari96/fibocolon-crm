'use server'

import { createClient } from '@/lib/supabase/server'
import { revalidatePath } from 'next/cache'

export async function createInteraction(formData: FormData) {
  const supabase = await createClient()
  
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) throw new Error('Unauthorized')

  const leadId = formData.get('lead_id') as string
  const status = formData.get('status') as string

  const interactionData = {
    lead_id: leadId,
    user_id: user.id,
    type: formData.get('type') as 'call' | 'email' | 'meeting' | 'note',
    outcome: formData.get('outcome') as string || null,
    notes: formData.get('notes') as string || null,
  }

  const { error: interactionError } = await (supabase.from('interactions') as any).insert(interactionData)
  
  if (interactionError) throw interactionError

  // Update lead status if provided
  if (status) {
    const { error: leadError } = await (supabase.from('leads') as any)
      .update({ status })
      .eq('id', leadId)
    
    if (leadError) throw leadError
  }
  
  revalidatePath(`/leads/${leadId}`)
  revalidatePath('/leads')
  revalidatePath('/dashboard')
}

