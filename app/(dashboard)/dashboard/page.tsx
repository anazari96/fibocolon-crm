import { createClient } from '@/lib/supabase/server'
import { redirect } from 'next/navigation'
import Link from 'next/link'

export default async function DashboardPage() {
  const supabase = await createClient()
  
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) redirect('/login')

  const { data: profile } = await supabase
    .from('profiles')
    .select('role')
    .eq('id', user.id)
    .single<{ role: 'admin' | 'sales' }>()

  const isAdmin = profile?.role === 'admin'

  // Get active leads count
  const leadsQuery = supabase
    .from('leads')
    .select('id, status, category_id, owner_id')
  
  if (!isAdmin) {
    leadsQuery.eq('owner_id', user.id)
  }
  
  const { data: allLeads } = await leadsQuery

  // Get deals
  const dealsQuery = supabase
    .from('deals')
    .select('id, stage, expected_amount, closed_amount, owner_id')
  
  if (!isAdmin) {
    dealsQuery.eq('owner_id', user.id)
  }
  
  const { data: deals } = await dealsQuery

  // Get commissions
  const commissionsQuery = supabase
    .from('commissions')
    .select('commission_amount, status, created_at, user_id')
  
  if (!isAdmin) {
    commissionsQuery.eq('user_id', user.id)
  }
  
  const { data: commissions } = await commissionsQuery

  // Get categories for leads by category
  const { data: categories } = await supabase
    .from('lead_categories')
    .select('id, name')
    .returns<Array<{ id: string; name: string }>>()

  // Calculate stats
  const activeLeads = (allLeads as any)?.filter((lead: any) => 
    !['won', 'lost'].includes(lead.status)
  ).length || 0

  const leadsByStatus = {
    new: (allLeads as any)?.filter((l: any) => l.status === 'new').length || 0,
    contacted: (allLeads as any)?.filter((l: any) => l.status === 'contacted').length || 0,
    qualified: (allLeads as any)?.filter((l: any) => l.status === 'qualified').length || 0,
    negotiating: (allLeads as any)?.filter((l: any) => l.status === 'negotiating').length || 0,
  }

  const pipelineDeals = (deals as any)?.filter((d: any) => 
    ['proposal', 'negotiation'].includes(d.stage)
  ).length || 0

  const closedRevenue = (deals as any)?.reduce((sum: number, deal: any) => {
    if (deal.stage === 'closed_won' && deal.closed_amount) {
      return sum + Number(deal.closed_amount)
    }
    return sum
  }, 0) || 0

  // Calculate commissions
  const totalCommissions = (commissions as any)?.reduce((sum: number, c: any) => 
    sum + Number(c.commission_amount), 0
  ) || 0

  const now = new Date()
  const monthStart = new Date(now.getFullYear(), now.getMonth(), 1)
  const mtdCommissions = (commissions as any)?.filter((c: any) => {
    const created = new Date(c.created_at)
    return created >= monthStart && c.user_id === user.id
  }).reduce((sum: number, c: any) => sum + Number(c.commission_amount), 0) || 0

  // Leads by category
  const leadsByCategory = categories?.map(cat => ({
    name: cat.name,
    count: (allLeads as any)?.filter((l: any) => l.category_id === cat.id).length || 0,
  })) || []

  // Revenue by category (from closed deals)
  let revenueQuery = supabase
    .from('deals')
    .select(`
      closed_amount,
      leads(
        category_id,
        lead_categories(name)
      )
    `)
    .eq('stage', 'closed_won')
    .not('closed_amount', 'is', null)
  
  if (!isAdmin) {
    revenueQuery = revenueQuery.eq('owner_id', user.id)
  }

  const { data: closedDealsWithLeads } = await revenueQuery

  const revenueByCategory: Record<string, number> = {}
  if (closedDealsWithLeads) {
    (closedDealsWithLeads as any).forEach((deal: any) => {
      const categoryName = deal.leads?.lead_categories?.name || 'Unknown'
      const amount = Number(deal.closed_amount) || 0
      revenueByCategory[categoryName] = (revenueByCategory[categoryName] || 0) + amount
    })
  }

  const StatCard = ({ title, value, subtitle }: { title: string; value: string | number; subtitle?: string }) => (
    <div className="bg-white overflow-hidden shadow rounded-lg">
      <div className="p-5">
        <div className="flex items-center">
          <div className="flex-shrink-0"></div>
          <div className="ml-5 w-0 flex-1">
            <dl>
              <dt className="text-sm font-medium text-gray-500 truncate">{title}</dt>
              <dd className="flex items-baseline">
                <div className="text-2xl font-semibold text-gray-900">{value}</div>
                {subtitle && <div className="ml-2 text-sm text-gray-500">{subtitle}</div>}
              </dd>
            </dl>
          </div>
        </div>
      </div>
    </div>
  )

  return (
    <div className="max-w-7xl mx-auto py-6 sm:px-6 lg:px-8">
      <div className="px-4 py-6 sm:px-0">
        <h1 className="text-2xl font-bold text-gray-900 mb-6">Dashboard</h1>

        {/* Key Metrics */}
        <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-4 mb-8">
          <StatCard title="Active Leads" value={activeLeads} />
          <StatCard title="Pipeline Deals" value={pipelineDeals} />
          <StatCard 
            title="Closed Revenue" 
            value={`$${closedRevenue.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`} 
          />
          <StatCard 
            title="Commissions (MTD)" 
            value={`$${mtdCommissions.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`}
            subtitle={`Total: $${totalCommissions.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`}
          />
        </div>

        <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
          {/* Leads by Status */}
          <div className="bg-white shadow rounded-lg">
            <div className="px-4 py-5 sm:p-6">
              <h3 className="text-lg leading-6 font-medium text-gray-900 mb-4">Leads by Status</h3>
              <div className="space-y-3">
                <div className="flex justify-between">
                  <span className="text-sm text-gray-600">New</span>
                  <span className="text-sm font-medium text-gray-900">{leadsByStatus.new}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-sm text-gray-600">Contacted</span>
                  <span className="text-sm font-medium text-gray-900">{leadsByStatus.contacted}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-sm text-gray-600">Qualified</span>
                  <span className="text-sm font-medium text-gray-900">{leadsByStatus.qualified}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-sm text-gray-600">Negotiating</span>
                  <span className="text-sm font-medium text-gray-900">{leadsByStatus.negotiating}</span>
                </div>
              </div>
            </div>
          </div>

          {/* Leads by Category */}
          <div className="bg-white shadow rounded-lg">
            <div className="px-4 py-5 sm:p-6">
              <h3 className="text-lg leading-6 font-medium text-gray-900 mb-4">Leads by Category</h3>
              <div className="space-y-3">
                {leadsByCategory.map((cat) => (
                  <div key={cat.name} className="flex justify-between">
                    <span className="text-sm text-gray-600">{cat.name}</span>
                    <span className="text-sm font-medium text-gray-900">{cat.count}</span>
                  </div>
                ))}
                {leadsByCategory.length === 0 && (
                  <p className="text-sm text-gray-500">No leads by category</p>
                )}
              </div>
            </div>
          </div>
        </div>

        {/* Revenue by Category */}
        <div className="mt-6 bg-white shadow rounded-lg">
          <div className="px-4 py-5 sm:p-6">
            <h3 className="text-lg leading-6 font-medium text-gray-900 mb-4">Revenue by Category</h3>
            <div className="space-y-3">
              {Object.entries(revenueByCategory).map(([category, revenue]) => (
                <div key={category} className="flex justify-between">
                  <span className="text-sm text-gray-600">{category}</span>
                  <span className="text-sm font-medium text-gray-900">
                    ${revenue.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
                  </span>
                </div>
              ))}
              {Object.keys(revenueByCategory).length === 0 && (
                <p className="text-sm text-gray-500">No revenue by category</p>
              )}
            </div>
          </div>
        </div>

        {/* Quick Actions */}
        <div className="mt-6 flex gap-4">
          <Link
            href="/leads/new"
            className="inline-flex items-center px-4 py-2 border border-transparent text-sm font-medium rounded-md shadow-sm text-white bg-blue-600 hover:bg-blue-700"
          >
            New Lead
          </Link>
          <Link
            href="/leads"
            className="inline-flex items-center px-4 py-2 border border-gray-300 text-sm font-medium rounded-md text-gray-700 bg-white hover:bg-gray-50"
          >
            View All Leads
          </Link>
          <Link
            href="/deals"
            className="inline-flex items-center px-4 py-2 border border-gray-300 text-sm font-medium rounded-md text-gray-700 bg-white hover:bg-gray-50"
          >
            View All Deals
          </Link>
        </div>
      </div>
    </div>
  )
}

