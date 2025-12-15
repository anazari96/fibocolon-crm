'use server'

import { createClient } from '@/lib/supabase/server'
import { revalidatePath } from 'next/cache'

export async function createCategory(formData: FormData) {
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

  const categoryData = {
    name: formData.get('name') as string,
    description: formData.get('description') as string || null,
  }

  const { error } = await (supabase.from('lead_categories') as any).insert(categoryData)
  
  if (error) throw error
  
  revalidatePath('/admin/categories')
  revalidatePath('/leads')
}

export async function updateCategory(id: string, formData: FormData) {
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

  const updateData: any = {}
  const name = formData.get('name')
  const description = formData.get('description')

  if (name) updateData.name = name
  if (description !== null) updateData.description = description || null

  const { error } = await (supabase.from('lead_categories') as any)
    .update(updateData)
    .eq('id', id)
  
  if (error) throw error
  
  revalidatePath('/admin/categories')
  revalidatePath('/leads')
}

export async function deleteCategory(id: string) {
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

  const { error } = await (supabase.from('lead_categories') as any)
    .delete()
    .eq('id', id)
  
  if (error) throw error
  
  revalidatePath('/admin/categories')
  revalidatePath('/leads')
}

