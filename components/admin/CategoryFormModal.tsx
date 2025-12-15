'use client'

import { useState, FormEvent } from 'react'
import { useRouter } from 'next/navigation'
import { Modal } from '@/components/ui/Modal'
import { Button } from '@/components/ui/Button'
import { Input } from '@/components/ui/Input'
import { createCategory, updateCategory } from '@/lib/actions/categories'

interface CategoryFormModalProps {
  category?: {
    id: string
    name: string
    description: string | null
  }
}

export function CategoryFormModal({ category }: CategoryFormModalProps) {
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
      
      if (category?.id) {
        await updateCategory(category.id, formData)
      } else {
        await createCategory(formData)
      }
      
      setIsOpen(false)
      router.refresh()
    } catch (err: any) {
      setError(err.message || 'An error occurred')
      setIsLoading(false)
    }
  }

  return (
    <>
      <Button onClick={() => setIsOpen(true)}>
        {category ? 'Edit' : 'New Category'}
      </Button>
      <Modal
        isOpen={isOpen}
        onClose={() => setIsOpen(false)}
        title={category ? 'Edit Category' : 'Create Category'}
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
              form="category-form"
              type="submit"
              isLoading={isLoading}
            >
              {category ? 'Update' : 'Create'}
            </Button>
          </div>
        }
      >
        <form id="category-form" onSubmit={handleSubmit}>
          {error && (
            <div className="mb-4 bg-red-50 border border-red-200 text-red-700 px-4 py-3 rounded">
              {error}
            </div>
          )}

          <div className="space-y-4">
            <Input
              label="Name"
              name="name"
              required
              defaultValue={category?.name}
            />
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">
                Description
              </label>
              <textarea
                name="description"
                rows={3}
                defaultValue={category?.description || ''}
                className="w-full px-3 py-2 border border-gray-300  text-gray-800 rounded-md shadow-sm focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
                placeholder="Optional description..."
              />
            </div>
          </div>
        </form>
      </Modal>
    </>
  )
}

