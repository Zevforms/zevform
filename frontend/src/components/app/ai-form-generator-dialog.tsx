'use client'

import { useState, useEffect } from 'react'
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog'
import { Button } from '@/components/ui/button'
import { Slider } from '@/components/ui/slider'
import { toast } from '@heroui/react'
import { useAIFormGenerator } from '@/hooks/use-ai'
import type { Form } from '@/types/database'
import { useRouter } from 'next/navigation'
import { apiFetch } from '@/lib/api'
import { useWorkspace } from '@/store/workspace'

interface AIFormGeneratorDialogProps {
  open: boolean
  onOpenChange: (open: boolean) => void
  onFormCreated?: (formId: string) => void
  initialPrompt?: string
}

const EXAMPLE_PROMPTS = [
  'Customer satisfaction survey',
  'Employee onboarding feedback',
  'Event registration',
  'Product feedback with NPS',
  'Job application form',
]

export function AIFormGeneratorDialog({ 
  open, 
  onOpenChange, 
  onFormCreated,
  initialPrompt 
}: AIFormGeneratorDialogProps) {
  const [prompt, setPrompt] = useState('')
  const [questionCount, setQuestionCount] = useState([5])
  const [isCreating, setIsCreating] = useState(false)
  const [aiQuota, setAiQuota] = useState<{ count: number; limit: number | null; remaining: number | null; plan: string } | null>(null)
  const [quotaLoading, setQuotaLoading] = useState(true)
  
  const router = useRouter()
  const { activeWorkspace } = useWorkspace()
  const { isGenerating, error, generateForm } = useAIFormGenerator()

  useEffect(() => {
    if (!open) return
    if (initialPrompt) setPrompt(initialPrompt)
    setQuotaLoading(true)
    apiFetch('/api/ai/count')
      .then(res => res.ok ? res.json() : null)
      .then(data => { if (data) setAiQuota(data) })
      .catch(() => {})
      .finally(() => setQuotaLoading(false))
  }, [open])

  const hasAIAccess = !quotaLoading && (aiQuota?.plan === 'pro' || (aiQuota?.remaining ?? 0) > 0)

  const handleGenerate = async () => {
    if (!prompt.trim()) {
      toast.danger('Please describe the form you want to create')
      return
    }

    const generatedForm = await generateForm(prompt, questionCount[0])
    
    if (!generatedForm) {
      toast.danger(error || 'Failed to generate form. Please try again.')
      return
    }

    setIsCreating(true)
    
    try {
      const res = await apiFetch('/api/forms', {
        method: 'POST',
        body: JSON.stringify({
          workspace_id: activeWorkspace?.id,
          title: generatedForm.title,
          description: generatedForm.description,
          questions: generatedForm.questions.map((q, index) => ({
            ...q,
            id: crypto.randomUUID(),
            order_index: index,
          })),
          settings: {
            showProgressBar: true,
            showQuestionNumbers: true,
            shuffleQuestions: false,
            generated_by_ai: true,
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
      const typedForm = (await res.json()) as Form

      toast.success(`"${generatedForm.title}" created with ${generatedForm.questions.length} questions`)

      if (aiQuota && aiQuota.remaining !== null) {
        setAiQuota({ ...aiQuota, count: aiQuota.count + 1, remaining: Math.max(0, (aiQuota.remaining ?? 0) - 1) })
      }

      onOpenChange(false)
      setPrompt('')
      
      if (onFormCreated) {
        onFormCreated(typedForm.id)
      }
    } catch (err) {
      toast.danger(err instanceof Error ? err.message : 'Failed to save form')
    } finally {
      setIsCreating(false)
    }
  }

  const isLoading = isGenerating || isCreating || quotaLoading

  // Upgrade gate
  if (!quotaLoading && !hasAIAccess) {
    return (
      <Dialog open={open} onOpenChange={onOpenChange}>
        <DialogContent className="sm:max-w-100 p-0 gap-0 overflow-hidden">
          <div className="px-5 pt-5 pb-4">
            <DialogHeader className="space-y-1">
              <DialogTitle className="text-(length:--font-size-regular) font-semibold">
                AI generation limit reached
              </DialogTitle>
            </DialogHeader>
            <p className="text-(length:--font-size-small) text-muted mt-2 leading-relaxed">
              You&apos;ve used all {aiQuota?.limit ?? 10} free AI-generated forms. Upgrade to Pro for unlimited generations.
            </p>
          </div>
          <div className="flex items-center justify-end gap-2 px-5 py-3 border-t bg-default/30">
            <Button
              variant="ghost"
              onClick={() => onOpenChange(false)}
              className="h-7 px-3 text-(length:--font-size-small) font-medium"
            >
              Cancel
            </Button>
            <Button
              onClick={() => router.push('/billing')}
              className="h-7 px-3 text-(length:--font-size-small) font-medium"
            >
              Upgrade to Pro
            </Button>
          </div>
        </DialogContent>
      </Dialog>
    )
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-130 p-0 gap-0 overflow-hidden">
        {/* Header */}
        <div className="px-5 pt-5 pb-0">
          <DialogHeader className="gap-0.5">
            <DialogTitle className="text-(length:--font-size-regular) font-semibold tracking-tight">
              Generate with AI
            </DialogTitle>
            <p className="text-(length:--font-size-small) text-muted">
              Describe the form you want to create and AI will generate it for you
            </p>
          </DialogHeader>
        </div>

        {/* Body */}
        <div className="px-5 py-4 space-y-4">
          {/* Prompt */}
          <div className="space-y-2">
            <label className="text-(length:--font-size-small) font-medium text-foreground">
              Describe your form
            </label>
            <textarea
              placeholder="A customer feedback survey for an e-commerce store..."
              value={prompt}
              onChange={(e) => setPrompt(e.target.value)}
              rows={3}
              disabled={isLoading}
              className="w-full rounded-(--control-border-radius) border border-border bg-transparent px-3 py-2 text-(length:--font-size-small) text-foreground placeholder:text-muted/60 focus:outline-none focus:ring-2 focus:ring-focus/20 focus:border-ring/40 disabled:opacity-50 resize-none transition-[border-color,box-shadow] duration-(--speed-quick)"
            />
          </div>

          {/* Examples */}
          <div className="flex flex-wrap gap-1.5">
            {EXAMPLE_PROMPTS.map((example) => (
              <button
                key={example}
                onClick={() => setPrompt(example)}
                disabled={isLoading}
                className="text-(length:--font-size-micro) px-2.5 py-1 rounded-full border border-border text-muted hover:text-foreground hover:border-foreground/20 hover:bg-default transition-all duration-(--speed-quick) disabled:opacity-40"
              >
                {example}
              </button>
            ))}
          </div>

          {/* Question count */}
          <div className="space-y-2.5 pt-1">
            <div className="flex items-center justify-between">
              <span className="text-(length:--font-size-small) font-medium text-foreground">
                Questions
              </span>
              <span className="text-(length:--font-size-small) tabular-nums text-muted font-medium">
                {questionCount[0]}
              </span>
            </div>
            <Slider
              value={questionCount}
              onValueChange={setQuestionCount}
              min={3}
              max={15}
              step={1}
              disabled={isLoading}
            />
          </div>

          {/* Error */}
          {error && (
            <p className="text-(length:--font-size-small) text-danger">
              {error}
            </p>
          )}
        </div>

        {/* Footer */}
        <div className="flex items-center justify-between px-5 py-3 border-t bg-default/30">
          {aiQuota && aiQuota.remaining !== null ? (
            <span className="text-(length:--font-size-micro) text-muted tabular-nums">
              {aiQuota.remaining} of {aiQuota.limit} generations remaining
            </span>
          ) : <span />}
          <div className="flex items-center gap-2">
            <Button
              variant="ghost"
              onClick={() => onOpenChange(false)}
              disabled={isLoading}
              className="h-7 px-3 text-(length:--font-size-small) font-medium"
            >
              Cancel
            </Button>
            <Button
              onClick={handleGenerate}
              disabled={isLoading || !prompt.trim()}
              className="h-7 px-3 text-(length:--font-size-small) font-medium"
            >
              {isLoading
                ? (isGenerating ? 'Generating...' : 'Creating...')
                : 'Generate form'
              }
            </Button>
          </div>
        </div>
      </DialogContent>
    </Dialog>
  )
}
