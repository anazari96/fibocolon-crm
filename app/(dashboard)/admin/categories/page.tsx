import { createClient } from '@/lib/supabase/server'
import { redirect } from 'next/navigation'
import { CategoriesList } from '@/components/admin/CategoriesList'
import { Button } from '@/components/ui/Button'
import { CategoryFormModal } from '@/components/admin/CategoryFormModal'

export default async function CategoriesPage() {
  const supabase = await createClient()
  
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) redirect('/login')

  const { data: profile, error: profileError } = await supabase
    .from('profiles')
    .select('role')
    .eq('id', user.id)
    .maybeSingle<{ role: 'admin' | 'sales' }>()

  if (profileError) {
    console.error('Profile query error:', profileError)
    redirect('/dashboard')
  }

  if (!profile) {
    console.error('Profile not found for user:', user.id)
    redirect('/dashboard')
  }

  if (profile.role !== 'admin') {
    redirect('/dashboard')
  }

  const { data: categories } = await supabase
    .from('lead_categories')
    .select('*')
    .order('name')

  // Get lead counts per category
  const { data: leads } = await supabase
    .from('leads')
    .select('category_id')
    .returns<Array<{ category_id: string }>>()

  const leadCounts: Record<string, number> = {}
  leads?.forEach((lead) => {
    leadCounts[lead.category_id] = (leadCounts[lead.category_id] || 0) + 1
  })

  return (
    <div className="max-w-7xl mx-auto py-6 sm:px-6 lg:px-8">
      <div className="px-4 py-6 sm:px-0">
        <div className="flex justify-between items-center mb-6">
          <h1 className="text-2xl font-bold text-gray-900">Lead Categories</h1>
          <CategoryFormModal />
        </div>

        <CategoriesList categories={categories || []} leadCounts={leadCounts} />
      </div>
    </div>
  )
}

