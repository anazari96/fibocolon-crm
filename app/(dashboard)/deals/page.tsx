import { createClient } from '@/lib/supabase/server'
import { redirect } from 'next/navigation'
import Link from 'next/link'
import { Table, TableRow, TableCell } from '@/components/ui/Table'
import { Button } from '@/components/ui/Button'

export default async function DealsPage({
  searchParams,
}: {
  searchParams: { stage?: string }
}) {
  const supabase = await createClient()
  
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) redirect('/login')

  const { data: profile } = await supabase
    .from('profiles')
    .select('role')
    .eq('id', user.id)
    .single<{ role: 'admin' | 'sales' }>()

  const isAdmin = profile?.role === 'admin'

  // Build query
  let dealsQuery = supabase
    .from('deals')
    .select(`
      id,
      stage,
      expected_amount,
      closed_amount,
      close_date,
      created_at,
      owner_id,
      leads!inner(
        company_name,
        contact_name,
        lead_categories(name)
      ),
      profiles!deals_owner_id_fkey(full_name)
    `)
    .order('created_at', { ascending: false })

  if (!isAdmin) {
    dealsQuery = dealsQuery.eq('owner_id', user.id)
  }

  // Apply filters
  if (searchParams.stage) {
    dealsQuery = dealsQuery.eq('stage', searchParams.stage)
  }

  const { data: deals } = await dealsQuery

  const stageOptions = [
    { value: '', label: 'All Stages' },
    { value: 'proposal', label: 'Proposal' },
    { value: 'negotiation', label: 'Negotiation' },
    { value: 'closed_won', label: 'Closed Won' },
    { value: 'closed_lost', label: 'Closed Lost' },
  ]

  const getStageColor = (stage: string) => {
    const colors: Record<string, string> = {
      proposal: 'bg-blue-100 text-blue-800',
      negotiation: 'bg-yellow-100 text-yellow-800',
      closed_won: 'bg-green-100 text-green-800',
      closed_lost: 'bg-red-100 text-red-800',
    }
    return colors[stage] || 'bg-gray-100 text-gray-800'
  }

  const formatCurrency = (amount: number | null) => {
    if (!amount) return '-'
    return `$${amount.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`
  }

  return (
    <div className="max-w-7xl mx-auto py-6 sm:px-6 lg:px-8">
      <div className="px-4 py-6 sm:px-0">
        <div className="flex justify-between items-center mb-6">
          <h1 className="text-2xl font-bold text-gray-900">Deals</h1>
        </div>

        {/* Filters */}
        <div className="bg-white p-4 rounded-lg shadow mb-6">
          <form method="get" className="flex gap-4">
            <div className="flex-1">
              <label className="block text-sm font-medium text-gray-700 mb-1">
                Stage
              </label>
              <select
                name="stage"
                defaultValue={searchParams.stage || ''}
                className="w-full px-3 py-2 border border-gray-300 rounded-md shadow-sm focus:outline-none focus:ring-blue-500 focus:border-blue-500"
              >
                {stageOptions.map((opt) => (
                  <option key={opt.value} value={opt.value}>
                    {opt.label}
                  </option>
                ))}
              </select>
            </div>
            <div className="flex items-end gap-2">
              <button
                type="submit"
                className="px-4 py-2 bg-blue-600 text-white rounded-md hover:bg-blue-700"
              >
                Filter
              </button>
              <Link
                href="/deals"
                className="px-4 py-2 bg-gray-200 text-gray-700 rounded-md hover:bg-gray-300"
              >
                Clear
              </Link>
            </div>
          </form>
        </div>

        {/* Deals Table */}
        <div className="bg-white shadow rounded-lg overflow-hidden">
          <Table
            headers={['Company', 'Contact', 'Category', 'Stage', 'Expected Amount', 'Closed Amount', 'Close Date', 'Owner', 'Actions']}
            emptyMessage="No deals found"
          >
            {deals?.map((deal: any) => (
              <TableRow key={deal.id}>
                <TableCell>
                  <Link
                    href={`/deals/${deal.id}`}
                    className="text-blue-600 hover:text-blue-800 font-medium"
                  >
                    {deal.leads?.company_name || '-'}
                  </Link>
                </TableCell>
                <TableCell>{deal.leads?.contact_name || '-'}</TableCell>
                <TableCell>{deal.leads?.lead_categories?.name || '-'}</TableCell>
                <TableCell>
                  <span
                    className={`px-2 py-1 text-xs font-semibold rounded-full ${getStageColor(
                      deal.stage
                    )}`}
                  >
                    {deal.stage}
                  </span>
                </TableCell>
                <TableCell>{formatCurrency(deal.expected_amount)}</TableCell>
                <TableCell>{formatCurrency(deal.closed_amount)}</TableCell>
                <TableCell>
                  {deal.close_date ? new Date(deal.close_date).toLocaleDateString() : '-'}
                </TableCell>
                <TableCell>{deal.profiles?.full_name || '-'}</TableCell>
                <TableCell>
                  <Link
                    href={`/deals/${deal.id}`}
                    className="text-blue-600 hover:text-blue-800 text-sm"
                  >
                    View
                  </Link>
                </TableCell>
              </TableRow>
            ))}
          </Table>
        </div>
      </div>
    </div>
  )
}

