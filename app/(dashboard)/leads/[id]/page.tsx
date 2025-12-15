import { createClient } from '@/lib/supabase/server'
import { redirect } from 'next/navigation'
import Link from 'next/link'
import { Button } from '@/components/ui/Button'
import { InteractionForm } from '@/components/leads/InteractionForm'
import { createInteraction } from '@/lib/actions/interactions'
import { createDeal } from '@/lib/actions/deals'

export default async function LeadDetailPage({
  params,
}: {
  params: Promise<{ id: string }>
}) {
  const { id } = await params
  const supabase = await createClient()
  
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) redirect('/login')

  const { data: profile } = await supabase
    .from('profiles')
    .select('role')
    .eq('id', user.id)
    .single<{ role: 'admin' | 'sales' }>()

  const isAdmin = profile?.role === 'admin'

  // Get lead
  const leadQuery = supabase
    .from('leads')
    .select(`
      *,
      lead_categories(name),
      profiles!leads_owner_id_fkey(full_name)
    `)
    .eq('id', id)

  if (!isAdmin) {
    leadQuery.eq('owner_id', user.id)
  }

  const { data: lead } = await leadQuery.single()

  if (!lead) {
    return (
      <div className="max-w-7xl mx-auto py-6 sm:px-6 lg:px-8">
        <div className="px-4 py-6 sm:px-0">
          <h1 className="text-2xl font-bold text-gray-900">Lead not found</h1>
          <Link href="/leads" className="text-blue-600 hover:text-blue-800">
            Back to Leads
          </Link>
        </div>
      </div>
    )
  }

  const leadData = lead as any

  // Get interactions
  const { data: interactions } = await supabase
    .from('interactions')
    .select(`
      *,
      profiles!interactions_user_id_fkey(full_name)
    `)
    .eq('lead_id', id)
    .order('created_at', { ascending: false })

  // Check if deal exists
  const { data: deal } = await supabase
    .from('deals')
    .select('id, stage')
    .eq('lead_id', id)
    .single()

  const getStatusColor = (status: string) => {
    const colors: Record<string, string> = {
      new: 'bg-blue-100 text-blue-800',
      contacted: 'bg-yellow-100 text-yellow-800',
      qualified: 'bg-green-100 text-green-800',
      negotiating: 'bg-purple-100 text-purple-800',
      won: 'bg-green-100 text-green-800',
      lost: 'bg-red-100 text-red-800',
    }
    return colors[status] || 'bg-gray-100 text-gray-800'
  }

  const getTypeColor = (type: string) => {
    const colors: Record<string, string> = {
      call: 'bg-blue-100 text-blue-800',
      email: 'bg-green-100 text-green-800',
      meeting: 'bg-purple-100 text-purple-800',
      note: 'bg-gray-100 text-gray-800',
    }
    return colors[type] || 'bg-gray-100 text-gray-800'
  }

  return (
    <div className="max-w-7xl mx-auto py-6 sm:px-6 lg:px-8">
      <div className="px-4 py-6 sm:px-0">
        <div className="mb-6">
          <Link href="/leads" className="text-blue-600 hover:text-blue-800 mb-4 inline-block">
            ← Back to Leads
          </Link>
        </div>

        <div className="bg-white shadow rounded-lg p-6 mb-6">
          <div className="flex justify-between items-start mb-4">
            <div>
              <h1 className="text-2xl font-bold text-gray-900">{leadData.company_name}</h1>
              <p className="text-gray-600 mt-1">{leadData.contact_name}</p>
            </div>
            <span
              className={`px-3 py-1 text-sm font-semibold rounded-full ${getStatusColor(
                leadData.status
              )}`}
            >
              {leadData.status}
            </span>
          </div>

          <div className="grid grid-cols-2 gap-4 mt-6">
            <div>
              <dt className="text-sm font-medium text-gray-500">Email</dt>
              <dd className="mt-1 text-sm text-gray-900">{leadData.email || '-'}</dd>
            </div>
            <div>
              <dt className="text-sm font-medium text-gray-500">Phone</dt>
              <dd className="mt-1 text-sm text-gray-900">{leadData.phone || '-'}</dd>
            </div>
            <div>
              <dt className="text-sm font-medium text-gray-500">Category</dt>
              <dd className="mt-1 text-sm text-gray-900">{leadData.lead_categories?.name || '-'}</dd>
            </div>
            <div>
              <dt className="text-sm font-medium text-gray-500">Owner</dt>
              <dd className="mt-1 text-sm text-gray-900">{leadData.profiles?.full_name || '-'}</dd>
            </div>
            <div>
              <dt className="text-sm font-medium text-gray-500">Source</dt>
              <dd className="mt-1 text-sm text-gray-900">{leadData.source || '-'}</dd>
            </div>
            <div>
              <dt className="text-sm font-medium text-gray-500">Created</dt>
              <dd className="mt-1 text-sm text-gray-900">
                {new Date(leadData.created_at).toLocaleString()}
              </dd>
            </div>
          </div>

          {leadData.status === 'qualified' && !deal && (
            <div className="mt-6 pt-6 border-t">
              <form action={createDeal}>
                <input type="hidden" name="lead_id" value={leadData.id} />
                <div className="flex items-center gap-4">
                  <div className="flex-1">
                    <label className="block text-sm font-medium text-gray-700 mb-1">
                      Expected Amount
                    </label>
                    <input
                      type="number"
                      name="expected_amount"
                      step="0.01"
                      className="w-full px-3 py-2 border text-gray-800 border-gray-300 rounded-md"
                      placeholder="0.00"
                    />
                  </div>
                  <div className="pt-6">
                    <Button type="submit">Convert to Deal</Button>
                  </div>
                </div>
              </form>
            </div>
          )}

          {deal && (
            <div className="mt-6 pt-6 border-t">
              <Link
                href={`/deals/${(deal as any).id}`}
                className="inline-flex items-center px-4 py-2 bg-blue-600 text-white rounded-md hover:bg-blue-700"
              >
                View Deal ({(deal as any).stage})
              </Link>
            </div>
          )}
        </div>

        {/* Interactions */}
        <div className="bg-white shadow rounded-lg p-6">
          <h2 className="text-lg font-semibold text-gray-900 mb-4">Interactions</h2>
          <InteractionForm leadId={id} currentStatus={leadData.status} />
          
          <div className="mt-6 space-y-4">
            {interactions?.map((interaction: any) => (
              <div key={interaction.id} className="border-l-4 border-blue-500 pl-4 py-2">
                <div className="flex justify-between items-start">
                  <div>
                    <div className="flex items-center gap-2">
                      <span
                        className={`px-2 py-1 text-xs font-semibold rounded ${getTypeColor(
                          interaction.type
                        )}`}
                      >
                        {interaction.type}
                      </span>
                      <span className="text-sm text-gray-600">
                        by {interaction.profiles?.full_name}
                      </span>
                      <span className="text-sm text-gray-400">
                        {new Date(interaction.created_at).toLocaleString()}
                      </span>
                    </div>
                    {interaction.outcome && (
                      <p className="mt-1 text-sm text-gray-700">
                        <strong>Outcome:</strong> {interaction.outcome}
                      </p>
                    )}
                    {interaction.notes && (
                      <p className="mt-1 text-sm text-gray-600">{interaction.notes}</p>
                    )}
                  </div>
                </div>
              </div>
            ))}
            {(!interactions || interactions.length === 0) && (
              <p className="text-sm text-gray-500">No interactions yet</p>
            )}
          </div>
        </div>
      </div>
    </div>
  )
}

