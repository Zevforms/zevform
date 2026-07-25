'use client'

import { useRouter } from 'next/navigation'
import { Button } from '@/components/ui/button'
import { IconPlusLarge } from '@central-icons-react/round-outlined-radius-3-stroke-1.5'
import { toast } from '@heroui/react'
import { apiFetch } from '@/lib/api'
import { useWorkspace } from '@/store/workspace'

export function NewFormButton() {
  const router = useRouter()
  const { activeWorkspace } = useWorkspace()

  const handleCreateForm = async () => {
    try {
      const res = await apiFetch('/api/forms', {
        method: 'POST',
        body: JSON.stringify({
          workspace_id: activeWorkspace?.id,
          title: 'Untitled Form',
          questions: [],
          settings: {
            showProgressBar: true,
            showQuestionNumbers: true,
            shuffleQuestions: false,
            theme: {
              primaryColor: '#000000',
              backgroundColor: '#ffffff',
              textColor: '#000000',
              fontFamily: 'Inter',
            },
          },
        }),
      })
      if (!res.ok) throw new Error('Failed to create form')
      const form = await res.json()
      router.push(`/forms/${form.id}/edit`)
    } catch (err) {
      console.error('Form creation error:', err)
      toast.danger(err instanceof Error ? err.message : 'Failed to create form')
    }
  }

  return (
    <Button
      size="sm"
      className="h-8 text-[12px] gap-1.5 rounded-lg px-3"
      onClick={handleCreateForm}
    >
      <IconPlusLarge className="h-3.5 w-3.5" />
      New form
    </Button>
  )
}
