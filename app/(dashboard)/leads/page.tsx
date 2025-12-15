import { createClient } from '@/lib/supabase/server'
import { redirect } from 'next/navigation'
import Link from 'next/link'
import { Table, TableRow, TableCell } from '@/components/ui/Table'
import { Button } from '@/components/ui/Button'

export default async function LeadsPage({
  searchParams,
}: {
  searchParams: { status?: string; category?: string; owner?: string }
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
  let leadsQuery = supabase
    .from('leads')
    .select(`
      id,
      company_name,
      contact_name,
      email,
      phone,
      status,
      created_at,
      category_id,
      owner_id,
      lead_categories(name),
      profiles!leads_owner_id_fkey(full_name)
    `)
    .order('created_at', { ascending: false })

  if (!isAdmin) {
    leadsQuery = leadsQuery.eq('owner_id', user.id)
  }

  // Apply filters
  if (searchParams.status) {
    leadsQuery = leadsQuery.eq('status', searchParams.status)
  }
  if (searchParams.category) {
    leadsQuery = leadsQuery.eq('category_id', searchParams.category)
  }
  if (searchParams.owner && isAdmin) {
    leadsQuery = leadsQuery.eq('owner_id', searchParams.owner)
  }

  const { data: leads } = await leadsQuery

  // Get categories for filter
  const { data: categories } = await supabase
    .from('lead_categories')
    .select('id, name')
    .order('name')
    .returns<Array<{ id: string; name: string }>>()

  // Get profiles for owner filter (admin only)
  let profiles: any[] = []
  if (isAdmin) {
    const { data: profilesData } = await supabase
      .from('profiles')
      .select('id, full_name')
      .eq('role', 'sales')
    profiles = profilesData || []
  }

  const statusOptions = [
    { value: '', label: 'All Statuses' },
    { value: 'new', label: 'New' },
    { value: 'contacted', label: 'Contacted' },
    { value: 'qualified', label: 'Qualified' },
    { value: 'negotiating', label: 'Negotiating' },
    { value: 'won', label: 'Won' },
    { value: 'lost', label: 'Lost' },
  ]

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

  return (
    <div className="max-w-7xl mx-auto py-6 sm:px-6 lg:px-8">
      <div className="px-4 py-6 sm:px-0">
        <div className="flex justify-between items-center mb-6">
          <h1 className="text-2xl font-bold text-gray-900">Leads</h1>
          <Link href="/leads/new">
            <Button>New Lead</Button>
          </Link>
        </div>

        {/* Filters */}
        <div className="bg-white p-4 rounded-lg shadow mb-6">
          <form method="get" className="grid grid-cols-1 gap-4 sm:grid-cols-3">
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
                Category
              </label>
              <select
                name="category"
                defaultValue={searchParams.category || ''}
                className="w-full px-3 py-2 border border-gray-300 rounded-md shadow-sm focus:outline-none focus:ring-blue-500 focus:border-blue-500"
              >
                <option value="">All Categories</option>
                {categories?.map((cat) => (
                  <option key={cat.id} value={cat.id}>
                    {cat.name}
                  </option>
                ))}
              </select>
            </div>
            {isAdmin && (
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">
                  Owner
                </label>
                <select
                  name="owner"
                  defaultValue={searchParams.owner || ''}
                  className="w-full px-3 py-2 border border-gray-300 rounded-md shadow-sm focus:outline-none focus:ring-blue-500 focus:border-blue-500"
                >
                  <option value="">All Owners</option>
                  {profiles.map((profile) => (
                    <option key={profile.id} value={profile.id}>
                      {profile.full_name}
                    </option>
                  ))}
                </select>
              </div>
            )}
            <div className="sm:col-span-3 flex gap-2">
              <button
                type="submit"
                className="px-4 py-2 bg-blue-600 text-white rounded-md hover:bg-blue-700"
              >
                Filter
              </button>
              <Link
                href="/leads"
                className="px-4 py-2 bg-gray-200 text-gray-700 rounded-md hover:bg-gray-300"
              >
                Clear
              </Link>
            </div>
          </form>
        </div>

        {/* Leads Table */}
        <div className="bg-white shadow rounded-lg overflow-hidden">
          <Table
            headers={['Company', 'Contact', 'Email', 'Phone', 'Category', 'Status', 'Owner', 'Created', 'Actions']}
            emptyMessage="No leads found"
          >
            {leads?.map((lead: any) => (
              <TableRow key={lead.id}>
                <TableCell>
                  <Link
                    href={`/leads/${lead.id}`}
                    className="text-blue-600 hover:text-blue-800 font-medium"
                  >
                    {lead.company_name}
                  </Link>
                </TableCell>
                <TableCell>{lead.contact_name}</TableCell>
                <TableCell>{lead.email || '-'}</TableCell>
                <TableCell>{lead.phone || '-'}</TableCell>
                <TableCell>{lead.lead_categories?.name || '-'}</TableCell>
                <TableCell>
                  <span
                    className={`px-2 py-1 text-xs font-semibold rounded-full ${getStatusColor(
                      lead.status
                    )}`}
                  >
                    {lead.status}
                  </span>
                </TableCell>
                <TableCell>{lead.profiles?.full_name || '-'}</TableCell>
                <TableCell>
                  {new Date(lead.created_at).toLocaleDateString()}
                </TableCell>
                <TableCell>
                  <Link
                    href={`/leads/${lead.id}`}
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

