'use server'

import { createClient } from '@/lib/supabase/server'
import { revalidatePath } from 'next/cache'

export async function createLead(formData: FormData) {
  const supabase = await createClient()
  
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) throw new Error('Unauthorized')

  const leadData = {
    company_name: formData.get('company_name') as string,
    contact_name: formData.get('contact_name') as string,
    email: formData.get('email') as string || null,
    phone: formData.get('phone') as string || null,
    source: formData.get('source') as string || null,
    status: (formData.get('status') as string) || 'new',
    category_id: formData.get('category_id') as string,
    owner_id: user.id,
  }

  const { error } = await (supabase.from('leads') as any).insert(leadData)
  
  if (error) throw error
  
  revalidatePath('/leads')
  revalidatePath('/dashboard')
}

export async function updateLead(id: string, formData: FormData) {
  const supabase = await createClient()
  
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) throw new Error('Unauthorized')

  const updateData: any = {}
  const company_name = formData.get('company_name')
  const contact_name = formData.get('contact_name')
  const email = formData.get('email')
  const phone = formData.get('phone')
  const source = formData.get('source')
  const status = formData.get('status')
  const category_id = formData.get('category_id')

  if (company_name) updateData.company_name = company_name
  if (contact_name) updateData.contact_name = contact_name
  if (email !== null) updateData.email = email || null
  if (phone !== null) updateData.phone = phone || null
  if (source !== null) updateData.source = source || null
  if (status) updateData.status = status
  if (category_id) updateData.category_id = category_id

  const { error } = await (supabase.from('leads') as any)
    .update(updateData)
    .eq('id', id)
  
  if (error) throw error
  
  revalidatePath('/leads')
  revalidatePath(`/leads/${id}`)
  revalidatePath('/dashboard')
}

