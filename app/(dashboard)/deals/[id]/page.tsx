import { createClient } from '@/lib/supabase/server'
import { redirect } from 'next/navigation'
import Link from 'next/link'
import { Button } from '@/components/ui/Button'
import { CloseDealModal } from '@/components/deals/CloseDealModal'
import { updateDeal } from '@/lib/actions/deals'

export default async function DealDetailPage({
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

  // Get deal
  const dealQuery = supabase
    .from('deals')
    .select(`
      *,
      leads!inner(
        id,
        company_name,
        contact_name,
        email,
        phone,
        status,
        lead_categories(name)
      ),
      profiles!deals_owner_id_fkey(full_name)
    `)
    .eq('id', id)

  if (!isAdmin) {
    dealQuery.eq('owner_id', user.id)
  }

  const { data: deal } = await dealQuery.single()

  if (!deal) {
    return (
      <div className="max-w-7xl mx-auto py-6 sm:px-6 lg:px-8">
        <div className="px-4 py-6 sm:px-0">
          <h1 className="text-2xl font-bold text-gray-900">Deal not found</h1>
          <Link href="/deals" className="text-blue-600 hover:text-blue-800">
            Back to Deals
          </Link>
        </div>
      </div>
    )
  }

  // Get commission if deal is closed_won
  const { data: commission } = await supabase
    .from('commissions')
    .select('*')
    .eq('deal_id', id)
    .single()

  const getStageColor = (stage: string) => {
    const colors: Record<string, string> = {
      proposal: 'bg-blue-100 text-blue-800',
      negotiation: 'bg-yellow-100 text-yellow-800',
      closed_won: 'bg-green-100 text-green-800',
      closed_lost: 'bg-red-100 text-red-800',
    }
    return colors[stage] || 'bg-gray-100 text-gray-800'
  }

  const getStatusColor = (status: string) => {
    const colors: Record<string, string> = {
      pending: 'bg-yellow-100 text-yellow-800',
      approved: 'bg-blue-100 text-blue-800',
      paid: 'bg-green-100 text-green-800',
    }
    return colors[status] || 'bg-gray-100 text-gray-800'
  }

  const formatCurrency = (amount: number | null) => {
    if (!amount) return '-'
    return `$${amount.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`
  }

  const dealData = deal as any
  const canClose = dealData.stage === 'proposal' || dealData.stage === 'negotiation'
  const isClosed = dealData.stage === 'closed_won' || dealData.stage === 'closed_lost'

  return (
    <div className="max-w-7xl mx-auto py-6 sm:px-6 lg:px-8">
      <div className="px-4 py-6 sm:px-0">
        <div className="mb-6">
          <Link href="/deals" className="text-blue-600 hover:text-blue-800 mb-4 inline-block">
            ← Back to Deals
          </Link>
        </div>

        <div className="bg-white shadow rounded-lg p-6 mb-6">
          <div className="flex justify-between items-start mb-4">
            <div>
              <h1 className="text-2xl font-bold text-gray-900">{dealData.leads?.company_name}</h1>
              <p className="text-gray-600 mt-1">{dealData.leads?.contact_name}</p>
            </div>
            <span
              className={`px-3 py-1 text-sm font-semibold rounded-full ${getStageColor(
                dealData.stage
              )}`}
            >
              {dealData.stage}
            </span>
          </div>

          <div className="grid grid-cols-2 gap-4 mt-6">
            <div>
              <dt className="text-sm font-medium text-gray-500">Category</dt>
              <dd className="mt-1 text-sm text-gray-900">{dealData.leads?.lead_categories?.name || '-'}</dd>
            </div>
            <div>
              <dt className="text-sm font-medium text-gray-500">Owner</dt>
              <dd className="mt-1 text-sm text-gray-900">{dealData.profiles?.full_name || '-'}</dd>
            </div>
            <div>
              <dt className="text-sm font-medium text-gray-500">Expected Amount</dt>
              <dd className="mt-1 text-sm text-gray-900">{formatCurrency(dealData.expected_amount)}</dd>
            </div>
            <div>
              <dt className="text-sm font-medium text-gray-500">Closed Amount</dt>
              <dd className="mt-1 text-sm text-gray-900">{formatCurrency(dealData.closed_amount)}</dd>
            </div>
            {dealData.close_date && (
              <div>
                <dt className="text-sm font-medium text-gray-500">Close Date</dt>
                <dd className="mt-1 text-sm text-gray-900">
                  {new Date(dealData.close_date).toLocaleDateString()}
                </dd>
              </div>
            )}
            <div>
              <dt className="text-sm font-medium text-gray-500">Created</dt>
              <dd className="mt-1 text-sm text-gray-900">
                {new Date(dealData.created_at).toLocaleString()}
              </dd>
            </div>
          </div>

          <div className="mt-6 pt-6 border-t">
            <Link
              href={`/leads/${dealData.leads?.id}`}
              className="text-blue-600 hover:text-blue-800 text-sm"
            >
              View Lead →
            </Link>
          </div>
        </div>

        {/* Commission Info */}
        {commission && (
          <div className="bg-white shadow rounded-lg p-6 mb-6">
            <h2 className="text-lg font-semibold text-gray-900 mb-4">Commission</h2>
            <div className="grid grid-cols-2 gap-4">
              <div>
                <dt className="text-sm font-medium text-gray-500">Deal Amount</dt>
                <dd className="mt-1 text-sm text-gray-900">{formatCurrency((commission as any).deal_amount)}</dd>
              </div>
              <div>
                <dt className="text-sm font-medium text-gray-500">Commission Rate</dt>
                <dd className="mt-1 text-sm text-gray-900">
                  {(Number((commission as any).commission_rate) * 100).toFixed(2)}%
                </dd>
              </div>
              <div>
                <dt className="text-sm font-medium text-gray-500">Commission Amount</dt>
                <dd className="mt-1 text-sm font-semibold text-gray-900">
                  {formatCurrency((commission as any).commission_amount)}
                </dd>
              </div>
              <div>
                <dt className="text-sm font-medium text-gray-500">Status</dt>
                <dd className="mt-1">
                  <span
                    className={`px-2 py-1 text-xs font-semibold rounded-full ${getStatusColor(
                      (commission as any).status
                    )}`}
                  >
                    {(commission as any).status}
                  </span>
                </dd>
              </div>
            </div>
          </div>
        )}

        {/* Close Deal Modal */}
        {canClose && (
          <CloseDealModal dealId={dealData.id} currentStage={dealData.stage} />
        )}
      </div>
    </div>
  )
}

