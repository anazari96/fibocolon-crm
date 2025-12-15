'use client'

import { FormEvent, useState } from 'react'
import { useRouter } from 'next/navigation'
import { Input } from '@/components/ui/Input'
import { Select } from '@/components/ui/Select'
import { Button } from '@/components/ui/Button'
import { createLead, updateLead } from '@/lib/actions/leads'

interface LeadFormProps {
  categories: Array<{ id: string; name: string }>
  initialData?: {
    id?: string
    company_name?: string
    contact_name?: string
    email?: string
    phone?: string
    source?: string
    status?: string
    category_id?: string
  }
}

export function LeadForm({ categories, initialData }: LeadFormProps) {
  const router = useRouter()
  const [isLoading, setIsLoading] = useState(false)
  const [error, setError] = useState<string | null>(null)

  const handleSubmit = async (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault()
    setError(null)
    setIsLoading(true)

    try {
      const formData = new FormData(e.currentTarget)
      
      if (initialData?.id) {
        await updateLead(initialData.id, formData)
      } else {
        await createLead(formData)
      }
      
      router.push('/leads')
      router.refresh()
    } catch (err: any) {
      setError(err.message || 'An error occurred')
      setIsLoading(false)
    }
  }

  const statusOptions = [
    { value: 'new', label: 'New' },
    { value: 'contacted', label: 'Contacted' },
    { value: 'qualified', label: 'Qualified' },
    { value: 'negotiating', label: 'Negotiating' },
    { value: 'won', label: 'Won' },
    { value: 'lost', label: 'Lost' },
  ]

  const categoryOptions = categories.map((cat) => ({
    value: cat.id,
    label: cat.name,
  }))

  return (
    <form onSubmit={handleSubmit} className="bg-white shadow rounded-lg p-6">
      {error && (
        <div className="mb-4 bg-red-50 border border-red-200 text-red-700 px-4 py-3 rounded">
          {error}
        </div>
      )}

      <div className="space-y-4">
        <Input
          label="Company Name"
          name="company_name"
          required
          defaultValue={initialData?.company_name}
        />
        <Input
          label="Contact Name"
          name="contact_name"
          required
          defaultValue={initialData?.contact_name}
        />
        <Input
          label="Email"
          name="email"
          type="email"
          defaultValue={initialData?.email}
        />
        <Input
          label="Phone"
          name="phone"
          type="tel"
          defaultValue={initialData?.phone}
        />
        <Input
          label="Source"
          name="source"
          defaultValue={initialData?.source}
        />
        <Select
          label="Category"
          name="category_id"
          required
          options={categoryOptions}
          defaultValue={initialData?.category_id}
        />
        <Select
          label="Status"
          name="status"
          required
          options={statusOptions}
          defaultValue={initialData?.status || 'new'}
        />
      </div>

      <div className="mt-6 flex gap-4">
        <Button type="submit" isLoading={isLoading}>
          {initialData?.id ? 'Update Lead' : 'Create Lead'}
        </Button>
        <Button
          type="button"
          variant="secondary"
          onClick={() => router.back()}
        >
          Cancel
        </Button>
      </div>
    </form>
  )
}

