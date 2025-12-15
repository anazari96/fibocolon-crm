'use client'

import { useState, FormEvent } from 'react'
import { useRouter } from 'next/navigation'
import { Modal } from '@/components/ui/Modal'
import { Button } from '@/components/ui/Button'
import { Input } from '@/components/ui/Input'
import { Select } from '@/components/ui/Select'
import { updateDeal } from '@/lib/actions/deals'

interface CloseDealModalProps {
  dealId: string
  currentStage: string
}

export function CloseDealModal({ dealId, currentStage }: CloseDealModalProps) {
  const [isOpen, setIsOpen] = useState(false)
  const [isLoading, setIsLoading] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const router = useRouter()

  const handleSubmit = async (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault()
    setError(null)
    setIsLoading(true)

    try {
      const formData = new FormData(e.currentTarget)
      await updateDeal(dealId, formData)
      setIsOpen(false)
      router.refresh()
    } catch (err: any) {
      setError(err.message || 'An error occurred')
      setIsLoading(false)
    }
  }

  const stageOptions = [
    { value: 'closed_won', label: 'Closed Won' },
    { value: 'closed_lost', label: 'Closed Lost' },
  ]

  return (
    <>
      <Button onClick={() => setIsOpen(true)}>Close Deal</Button>
      <Modal
        isOpen={isOpen}
        onClose={() => setIsOpen(false)}
        title="Close Deal"
        footer={
          <div className="flex justify-end gap-2">
            <Button
              variant="secondary"
              onClick={() => setIsOpen(false)}
              disabled={isLoading}
            >
              Cancel
            </Button>
            <Button
              form="close-deal-form"
              type="submit"
              isLoading={isLoading}
            >
              Close Deal
            </Button>
          </div>
        }
      >
        <form id="close-deal-form" onSubmit={handleSubmit}>
          {error && (
            <div className="mb-4 bg-red-50 border border-red-200 text-red-700 px-4 py-3 rounded">
              {error}
            </div>
          )}

          <div className="space-y-4">
            <Select
              label="Stage"
              name="stage"
              required
              options={stageOptions}
            />
            <Input
              label="Closed Amount"
              name="closed_amount"
              type="number"
              step="0.01"
              required
              placeholder="0.00"
            />
            <Input
              label="Close Date"
              name="close_date"
              type="date"
              required
              defaultValue={new Date().toISOString().split('T')[0]}
            />
          </div>
        </form>
      </Modal>
    </>
  )
}

