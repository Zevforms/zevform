'use client'

import { useRouter } from 'next/navigation'
import { Button } from '@/components/ui/button'
import { IconPlusLarge, IconFileText } from '@central-icons-react/round-outlined-radius-3-stroke-1.5'
import { toast } from '@heroui/react'
import { apiFetch } from '@/lib/api'
import { useWorkspace } from '@/store/workspace'

export function EmptyState() {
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
    <div className="flex flex-col items-center justify-center py-24">
      <div className="w-12 h-12 rounded-2xl bg-default/50 flex items-center justify-center mb-4">
        <IconFileText className="w-5 h-5 text-muted/40" strokeWidth={1.5} />
      </div>
      <h3 className="font-semibold text-[15px] tracking-tight mb-1">
        No forms yet
      </h3>
      <p className="text-muted/60 text-[13px] max-w-xs mx-auto text-center mb-5">
        Create your first form to start collecting responses
      </p>
      <Button onClick={handleCreateForm} size="sm" className="h-8 text-[12px] gap-1.5">
        <IconPlusLarge className="w-3.5 h-3.5" />
        Create form
      </Button>
    </div>
  )
}
