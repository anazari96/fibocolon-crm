import { createClient } from '@/lib/supabase/server'
import { redirect } from 'next/navigation'
import { Table, TableRow, TableCell } from '@/components/ui/Table'
import { updateCommissionStatus } from '@/lib/actions/commissions'
import { CommissionStatusButton } from '@/components/commissions/CommissionStatusButton'

export default async function CommissionsPage({
  searchParams,
}: {
  searchParams: { status?: string; start_date?: string; end_date?: string }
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
  let commissionsQuery = supabase
    .from('commissions')
    .select(`
      id,
      deal_amount,
      commission_rate,
      commission_amount,
      status,
      created_at,
      user_id,
      deals!inner(
        leads!inner(
          company_name,
          lead_categories(name)
        )
      ),
      profiles!commissions_user_id_fkey(full_name)
    `)
    .order('created_at', { ascending: false })

  if (!isAdmin) {
    commissionsQuery = commissionsQuery.eq('user_id', user.id)
  }

  // Apply filters
  if (searchParams.status) {
    commissionsQuery = commissionsQuery.eq('status', searchParams.status)
  }

  if (searchParams.start_date) {
    commissionsQuery = commissionsQuery.gte('created_at', searchParams.start_date)
  }

  if (searchParams.end_date) {
    commissionsQuery = commissionsQuery.lte('created_at', searchParams.end_date)
  }

  const { data: commissions } = await commissionsQuery

  // Calculate totals
  const totals = (commissions as any)?.reduce(
    (acc: any, c: any) => {
      const amount = Number(c.commission_amount)
      acc.total += amount
      if (c.status === 'pending') acc.pending += amount
      if (c.status === 'approved') acc.approved += amount
      if (c.status === 'paid') acc.paid += amount
      return acc
    },
    { total: 0, pending: 0, approved: 0, paid: 0 }
  ) || { total: 0, pending: 0, approved: 0, paid: 0 }

  const statusOptions = [
    { value: '', label: 'All Statuses' },
    { value: 'pending', label: 'Pending' },
    { value: 'approved', label: 'Approved' },
    { value: 'paid', label: 'Paid' },
  ]

  const getStatusColor = (status: string) => {
    const colors: Record<string, string> = {
      pending: 'bg-yellow-100 text-yellow-800',
      approved: 'bg-blue-100 text-blue-800',
      paid: 'bg-green-100 text-green-800',
    }
    return colors[status] || 'bg-gray-100 text-gray-800'
  }

  const formatCurrency = (amount: number) => {
    return `$${amount.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`
  }

  return (
    <div className="max-w-7xl mx-auto py-6 sm:px-6 lg:px-8">
      <div className="px-4 py-6 sm:px-0">
        <h1 className="text-2xl font-bold text-gray-900 mb-6">Commissions</h1>

        {/* Summary Cards */}
        <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-4 mb-6">
          <div className="bg-white overflow-hidden shadow rounded-lg">
            <div className="p-5">
              <dt className="text-sm font-medium text-gray-500">Total Commissions</dt>
              <dd className="mt-1 text-2xl font-semibold text-gray-900">{formatCurrency(totals.total)}</dd>
            </div>
          </div>
          <div className="bg-white overflow-hidden shadow rounded-lg">
            <div className="p-5">
              <dt className="text-sm font-medium text-gray-500">Pending</dt>
              <dd className="mt-1 text-2xl font-semibold text-yellow-600">{formatCurrency(totals.pending)}</dd>
            </div>
          </div>
          <div className="bg-white overflow-hidden shadow rounded-lg">
            <div className="p-5">
              <dt className="text-sm font-medium text-gray-500">Approved</dt>
              <dd className="mt-1 text-2xl font-semibold text-blue-600">{formatCurrency(totals.approved)}</dd>
            </div>
          </div>
          <div className="bg-white overflow-hidden shadow rounded-lg">
            <div className="p-5">
              <dt className="text-sm font-medium text-gray-500">Paid</dt>
              <dd className="mt-1 text-2xl font-semibold text-green-600">{formatCurrency(totals.paid)}</dd>
            </div>
          </div>
        </div>

        {/* Filters */}
        <div className="bg-white p-4 rounded-lg shadow mb-6">
          <form method="get" className="grid grid-cols-1 gap-4 sm:grid-cols-4">
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">
                Status
              </label>
              <select
                name="status"
                defaultValue={searchParams.status || ''}
                className="w-full px-3 py-2 border border-gray-300 rounded-md shadow-sm focus:outline-none focus:ring-blue-500 focus:border-blue-500"
              >
                {statusOptions.map((opt) => (
                  <option key={opt.value} value={opt.value}>
                    {opt.label}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">
                Start Date
              </label>
              <input
                type="date"
                name="start_date"
                defaultValue={searchParams.start_date || ''}
                className="w-full px-3 py-2 border border-gray-300 rounded-md shadow-sm focus:outline-none focus:ring-blue-500 focus:border-blue-500"
              />
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">
                End Date
              </label>
              <input
                type="date"
                name="end_date"
                defaultValue={searchParams.end_date || ''}
                className="w-full px-3 py-2 border border-gray-300 rounded-md shadow-sm focus:outline-none focus:ring-blue-500 focus:border-blue-500"
              />
            </div>
            <div className="flex items-end gap-2">
              <button
                type="submit"
                className="px-4 py-2 bg-blue-600 text-white rounded-md hover:bg-blue-700"
              >
                Filter
              </button>
              <a
                href="/commissions"
                className="px-4 py-2 bg-gray-200 text-gray-700 rounded-md hover:bg-gray-300"
              >
                Clear
              </a>
            </div>
          </form>
        </div>

        {/* Commissions Table */}
        <div className="bg-white shadow rounded-lg overflow-hidden">
          <Table
            headers={['Company', 'Category', 'Deal Amount', 'Rate', 'Commission', 'Status', 'Sales Rep', 'Created', ...(isAdmin ? ['Actions'] : [])]}
            emptyMessage="No commissions found"
          >
            {(commissions as any)?.map((commission: any) => (
              <TableRow key={commission.id}>
                <TableCell>
                  {commission.deals?.leads?.company_name || '-'}
                </TableCell>
                <TableCell>
                  {commission.deals?.leads?.lead_categories?.name || '-'}
                </TableCell>
                <TableCell>{formatCurrency(Number(commission.deal_amount))}</TableCell>
                <TableCell>
                  {(Number(commission.commission_rate) * 100).toFixed(2)}%
                </TableCell>
                <TableCell className="font-semibold">
                  {formatCurrency(Number(commission.commission_amount))}
                </TableCell>
                <TableCell>
                  <span
                    className={`px-2 py-1 text-xs font-semibold rounded-full ${getStatusColor(
                      commission.status
                    )}`}
                  >
                    {commission.status}
                  </span>
                </TableCell>
                <TableCell>{commission.profiles?.full_name || '-'}</TableCell>
                <TableCell>
                  {new Date(commission.created_at).toLocaleDateString()}
                </TableCell>
                {isAdmin && (
                  <TableCell>
                    <CommissionStatusButton
                      commissionId={commission.id}
                      currentStatus={commission.status}
                    />
                  </TableCell>
                )}
              </TableRow>
            ))}
          </Table>
        </div>
      </div>
    </div>
  )
}

