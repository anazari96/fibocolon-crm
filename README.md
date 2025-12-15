# Sales CRM

A simple, open-source CRM dashboard for tracking sales and customer interactions. Built with Next.js 14+ (App Router), TypeScript, and Supabase.

## Features

- **Lead Management**: Track leads through the sales pipeline (new → contacted → qualified → negotiating → won/lost)
- **Deal Pipeline**: Manage deals from proposal to closing
- **Interactions**: Log all customer interactions (calls, emails, meetings, notes)
- **Commissions**: Automatic commission calculation when deals are closed
- **Category Management**: Organize leads by categories (Clinic, Law Firm, Retail, SaaS, etc.)
- **Role-Based Access**: Admin and Sales roles with appropriate permissions
- **Row Level Security**: Database-level security enforced via Supabase RLS

## Tech Stack

- **Framework**: Next.js 14+ (App Router)
- **Language**: TypeScript
- **Database**: Supabase (PostgreSQL)
- **Authentication**: Supabase Auth
- **Security**: Row Level Security (RLS)
- **Styling**: Tailwind CSS
- **Deployment**: Vercel-ready

## Prerequisites

- Node.js 18+ installed
- A Supabase account and project
- npm or yarn package manager

## Setup Instructions

### 1. Clone and Install Dependencies

```bash
cd fibocolon-crm
npm install
```

### 2. Set Up Supabase

1. Create a new project at [supabase.com](https://supabase.com)
2. Go to Project Settings → API
3. Copy your Project URL and anon/public key

### 3. Configure Environment Variables

Create a `.env.local` file in the root directory:

```env
NEXT_PUBLIC_SUPABASE_URL=your_supabase_project_url
NEXT_PUBLIC_SUPABASE_ANON_KEY=your_supabase_anon_key
```

### 4. Set Up Database Schema

1. Open your Supabase project dashboard
2. Go to SQL Editor
3. Run the schema file: `supabase/schema.sql`
4. Run the RLS policies file: `supabase/rls-policies.sql`

**Important**: Run `schema.sql` first, then `rls-policies.sql`.

### 5. Create Initial Admin User

After running the schema, create your first admin user:

1. Go to Authentication → Users in Supabase dashboard
2. Create a new user (or use the Supabase Auth signup)
3. Go to SQL Editor and run:

```sql
INSERT INTO profiles (id, full_name, role, commission_rate)
VALUES (
  'user-uuid-here',  -- Replace with the user's UUID from auth.users
  'Admin User',
  'admin',
  0.1000
);
```

### 6. Run the Development Server

```bash
npm run dev
```

Open [http://localhost:3000](http://localhost:3000) in your browser.

### 7. Create Lead Categories (Admin Only)

1. Log in as admin
2. Navigate to Categories page (`/admin/categories`)
3. Create categories like "Clinic", "Law Firm", "Retail", "SaaS", etc.

## Database Schema

### Tables

- **profiles**: User profiles linked to auth.users
- **lead_categories**: Categories for organizing leads
- **leads**: Sales leads with company and contact information
- **interactions**: Logged interactions (calls, emails, meetings, notes)
- **deals**: Deals created from qualified leads
- **commissions**: Automatically created when deals are closed_won

### Key Relationships

- A lead belongs to a category (required)
- A lead has one owner (sales rep)
- Interactions belong to a lead
- Deals are created from leads (one deal per lead)
- Commissions are auto-created when deals are closed_won

### Business Rules

- Leads must have a category
- Interactions are immutable (no deletions)
- Only one active deal per lead
- Commissions are automatically created on closed_won deals
- Commission amount = deal_amount × commission_rate

## Row Level Security (RLS)

All tables have RLS enabled with the following policies:

- **Profiles**: Users can read their own, admins can read all
- **Lead Categories**: Readable by all, writable by admins only
- **Leads**: Sales reps see own leads, admins see all
- **Interactions**: Users see interactions for leads they own
- **Deals**: Users see deals they own, admins see all
- **Commissions**: Sales reps see own commissions (read-only), admins have full access

## Pages & Routes

- `/login` - Authentication page
- `/dashboard` - Overview with key metrics
- `/leads` - List all leads with filters
- `/leads/new` - Create new lead
- `/leads/[id]` - Lead details with interactions
- `/deals` - List all deals with filters
- `/deals/[id]` - Deal details and close deal
- `/commissions` - Commission tracking with filters
- `/admin/categories` - Category management (admin only)

## Development

```bash
# Run development server
npm run dev

# Build for production
npm run build

# Start production server
npm start

# Run linter
npm run lint
```

## Project Structure

```
├── app/                    # Next.js App Router pages
│   ├── dashboard/         # Dashboard page
│   ├── leads/             # Leads pages (list, detail, new)
│   ├── deals/             # Deals pages (list, detail)
│   ├── commissions/       # Commissions page
│   ├── admin/             # Admin pages (categories)
│   └── login/             # Authentication page
├── components/            # React components
│   ├── ui/               # Reusable UI components
│   ├── leads/            # Lead-specific components
│   ├── deals/            # Deal-specific components
│   ├── commissions/      # Commission components
│   └── admin/            # Admin components
├── lib/                   # Utilities and server actions
│   ├── supabase/         # Supabase client configuration
│   └── actions/          # Server actions for mutations
├── supabase/             # Database schema and policies
│   ├── schema.sql        # Database schema
│   └── rls-policies.sql  # Row Level Security policies
└── middleware.ts         # Next.js middleware for auth
```

## Features Overview

### Lead Management
- Create and edit leads
- Track lead status through pipeline
- Filter by status, category, and owner
- View lead details with interaction timeline

### Deal Pipeline
- Convert qualified leads to deals
- Track deal stages (proposal, negotiation, closed)
- Close deals with amounts and dates
- Automatic commission creation

### Interactions
- Log calls, emails, meetings, and notes
- View interaction timeline per lead
- Immutable interaction history

### Commissions
- Automatic calculation on deal close
- Track commission status (pending, approved, paid)
- Filter by date range and status
- Admin can update commission status

### Categories
- Admin-only category management
- Required for all leads
- Cannot delete if referenced by leads

## Deployment

### Deploy to Vercel

1. Push your code to GitHub
2. Import project in Vercel
3. Add environment variables:
   - `NEXT_PUBLIC_SUPABASE_URL`
   - `NEXT_PUBLIC_SUPABASE_ANON_KEY`
4. Deploy

### Environment Variables

Ensure these are set in your production environment:
- `NEXT_PUBLIC_SUPABASE_URL`
- `NEXT_PUBLIC_SUPABASE_ANON_KEY`

## Security Notes

- All database operations are secured via Row Level Security
- Server-side authentication checks in all actions
- No sensitive data exposed to client
- Admin-only routes protected server-side

## License

This project is publicly licensed and open source. Feel free to use, modify, and distribute as needed.

## Support

For issues or questions, contact your system administrator.
