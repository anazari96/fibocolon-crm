import { createClient } from '@/lib/supabase/server'
import { redirect } from 'next/navigation'
import { createLead } from '@/lib/actions/leads'
import { LeadForm } from '@/components/leads/LeadForm'

export default async function NewLeadPage() {
  const supabase = await createClient()
  
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) redirect('/login')

  const { data: categories } = await supabase
    .from('lead_categories')
    .select('id, name')
    .order('name')

  return (
    <div className="max-w-3xl mx-auto py-6 sm:px-6 lg:px-8">
      <div className="px-4 py-6 sm:px-0">
        <h1 className="text-2xl font-bold text-gray-900 mb-6">Create New Lead</h1>
        <LeadForm categories={categories || []} />
      </div>
    </div>
  )
}

