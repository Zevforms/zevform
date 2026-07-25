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
    <div className="border border-dashed border-border/50 rounded-lg p-8 text-center">
      <div className="w-12 h-12 rounded-lg bg-default/50 flex items-center justify-center mx-auto mb-4">
        <IconFileText className="w-6 h-6 text-muted/40" strokeWidth={1.5} />
      </div>
      <h3 className="font-medium text-[14px] tracking-tight mb-1">
        No forms yet
      </h3>
      <p className="text-muted/70 text-[12px] max-w-sm mx-auto mb-4">
        Create your first form to start collecting responses from your audience
      </p>
      <Button onClick={handleCreateForm} size="sm" className="h-8 text-[12px]">
        
        Create your first form
      </Button>
    </div>
  )
}
