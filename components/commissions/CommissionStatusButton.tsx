'use client'

import { useState } from 'react'
import { useRouter } from 'next/navigation'
import { updateCommissionStatus } from '@/lib/actions/commissions'

interface CommissionStatusButtonProps {
  commissionId: string
  currentStatus: 'pending' | 'approved' | 'paid'
}

export function CommissionStatusButton({ commissionId, currentStatus }: CommissionStatusButtonProps) {
  const router = useRouter()
  const [isLoading, setIsLoading] = useState(false)

  const handleStatusChange = async (newStatus: 'pending' | 'approved' | 'paid') => {
    setIsLoading(true)
    try {
      await updateCommissionStatus(commissionId, newStatus)
      router.refresh()
    } catch (error) {
      console.error('Failed to update commission status:', error)
      setIsLoading(false)
    }
  }

  if (currentStatus === 'paid') {
    return <span className="text-sm text-gray-500">Paid</span>
  }

  const nextStatus: Record<string, 'approved' | 'paid'> = {
    pending: 'approved',
    approved: 'paid',
  }

  return (
    <select
      value={currentStatus}
      onChange={(e) => handleStatusChange(e.target.value as 'pending' | 'approved' | 'paid')}
      disabled={isLoading}
      className="text-sm border border-gray-300 rounded px-2 py-1"
    >
      <option value="pending">Pending</option>
      <option value="approved">Approved</option>
      <option value="paid">Paid</option>
    </select>
  )
}

