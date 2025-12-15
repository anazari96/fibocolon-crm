'use client'

import { FormEvent, useState, useRef } from 'react'
import { useRouter } from 'next/navigation'
import { Input } from '@/components/ui/Input'
import { Select } from '@/components/ui/Select'
import { Button } from '@/components/ui/Button'
import { createInteraction } from '@/lib/actions/interactions'

interface InteractionFormProps {
  leadId: string
  currentStatus?: string
}

export function InteractionForm({ leadId, currentStatus }: InteractionFormProps) {
  const router = useRouter()
  const formRef = useRef<HTMLFormElement>(null)
  const [isLoading, setIsLoading] = useState(false)
  const [error, setError] = useState<string | null>(null)

  const handleSubmit = async (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault()
    setError(null)
    setIsLoading(true)

    try {
      const formData = new FormData(e.currentTarget)
      formData.append('lead_id', leadId)
      
      await createInteraction(formData)
      
      // Reset form
      if (formRef.current) {
        formRef.current.reset()
      }
      router.refresh()
      setIsLoading(false)
    } catch (err: any) {
      setError(err.message || 'An error occurred')
      setIsLoading(false)
    }
  }

  const typeOptions = [
    { value: 'call', label: 'Call' },
    { value: 'email', label: 'Email' },
    { value: 'meeting', label: 'Meeting' },
    { value: 'note', label: 'Note' },
  ]

  const statusOptions = [
    { value: '', label: 'No change' },
    { value: 'new', label: 'New' },
    { value: 'contacted', label: 'Contacted' },
    { value: 'qualified', label: 'Qualified' },
    { value: 'negotiating', label: 'Negotiating' },
    { value: 'won', label: 'Won' },
    { value: 'lost', label: 'Lost' },
  ]

  return (
    <form ref={formRef} onSubmit={handleSubmit} className="border rounded-lg p-4 mb-6">
      {error && (
        <div className="mb-4 bg-red-50 border border-red-200 text-red-700 px-4 py-3 rounded">
          {error}
        </div>
      )}

      <h3 className="text-sm font-medium text-gray-900 mb-4">Add Interaction</h3>
      
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
        <Select
          label="Type"
          name="type"
          required
          options={typeOptions}
        />
        <Select
          label="Update Lead Status"
          name="status"
          options={statusOptions}
          defaultValue={currentStatus || ''}
        />
      </div>
      
      <div className="mt-4">
        <Input
          label="Outcome"
          name="outcome"
          placeholder="e.g., Follow-up scheduled"
        />
      </div>
      
      <div className="mt-4">
        <label className="block text-sm font-medium text-gray-700 mb-1">
          Notes
        </label>
        <textarea
          name="notes"
          rows={3}
          className="w-full px-3 py-2 border border-gray-300 text-gray-800 rounded-md shadow-sm focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
          placeholder="Add notes about this interaction..."
        />
      </div>

      <div className="mt-4">
        <Button type="submit" isLoading={isLoading}>
          Add Interaction
        </Button>
      </div>
    </form>
  )
}

