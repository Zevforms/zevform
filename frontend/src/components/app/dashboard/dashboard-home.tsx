'use client'

import { useState, useMemo, useEffect } from 'react'
import { useRouter } from 'next/navigation'
import { toast } from '@heroui/react'
import { Card } from '@/components/ui/card'
import { useAIFormGenerator } from '@/hooks/use-ai'
import { IconPlusLarge, IconArrowUp, IconLoader } from '@central-icons-react/round-outlined-radius-3-stroke-1.5'
import type { Form } from '@/types/database'
import { apiFetch } from '@/lib/api'
import { useWorkspace } from '@/store/workspace'

const SUGGESTIONS = [
  'Customer satisfaction survey for e-commerce',
  'Employee onboarding feedback form',
  'Event registration with dietary preferences',
  'Product feedback survey with NPS scoring',
  'Job application form with file uploads',
  'Website usability testing questionnaire',
  'Course evaluation form for students',
  'Bug report form for software products',
  'Client intake form for consulting',
  'Newsletter signup with preferences',
]

export function DashboardHome() {
  const router = useRouter()
  const { activeWorkspace } = useWorkspace()
  const [prompt, setPrompt] = useState('')
  const [isFocused, setIsFocused] = useState(false)
  const [isSaving, setIsSaving] = useState(false)
  const [aiQuota, setAiQuota] = useState<{ count: number; limit: number | null; remaining: number | null; plan: string } | null>(null)

  const { isGenerating, error, generateForm } = useAIFormGenerator()

  useEffect(() => {
    apiFetch('/api/ai/count')
      .then(res => res.ok ? res.json() : null)
      .then(data => { if (data) setAiQuota(data) })
      .catch(() => {})
  }, [])

  const isLoading = isGenerating || isSaving
  const hasQuota = aiQuota?.plan === 'pro' || (aiQuota?.remaining ?? 1) > 0

  const filteredSuggestions = useMemo(() => {
    if (!prompt.trim()) return []
    const lower = prompt.toLowerCase()
    return SUGGESTIONS.filter(s => s.toLowerCase().includes(lower)).slice(0, 3)
  }, [prompt])

  const handleCreateBlank = async () => {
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
      toast.danger(err instanceof Error ? err.message : 'Failed to create form')
    }
  }

  const handleSubmit = async () => {
    if (!prompt.trim() || isLoading) return

    if (!hasQuota) {
      toast.danger(`You've used all ${aiQuota?.limit ?? 10} free AI generations. Upgrade to Pro for unlimited.`)
      router.push('/billing')
      return
    }

    const generatedForm = await generateForm(prompt, 5)

    if (!generatedForm) {
      toast.danger(error || 'Failed to generate form. Please try again.')
      return
    }

    setIsSaving(true)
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
      if (!res.ok) throw new Error('Failed to save form')
      const form = await res.json()
      toast.success(`"${generatedForm.title}" created with ${generatedForm.questions.length} questions`)
      setPrompt('')
      router.push(`/forms/${form.id}/edit`)
    } catch (err) {
      toast.danger(err instanceof Error ? err.message : 'Failed to save form')
    } finally {
      setIsSaving(false)
    }
  }


  const handleSuggestionClick = (suggestion: string) => {
    setPrompt(suggestion)
    // Trigger generation directly after setting prompt
    setTimeout(() => {
      const input = document.querySelector<HTMLInputElement>('[data-home-input]')
      if (input) {
        input.dispatchEvent(new KeyboardEvent('keydown', { key: 'Enter', bubbles: true }))
      }
    }, 50)
  }

  return (
    <div className="flex flex-col items-center justify-center min-h-[calc(100svh-2.25rem)]">
      <div className="w-full max-w-2xl flex flex-col items-center">
        {/* Title */}
        <img src="/logo.svg" alt="Zevform" className="w-10 h-10 mb-3 rounded-lg border border-border/50" />
        <p className="text-(length:--font-size-small) text-muted font-medium mb-2">
          Zevform AI
        </p>
        <h1 className="text-2xl font-semibold tracking-tight mb-6">
          What would you like to create?
        </h1>

        {/* Input */}
        <div className="w-141.25 relative">
          <Card className="flex flex-col w-full h-40 p-0 rounded-2xl border border-border shadow-none focus-within:border-foreground/20 transition-colors duration-(--speed-quick)">
            <textarea
              data-home-input
              placeholder="Describe your form..."
              value={prompt}
              onChange={(e) => setPrompt(e.target.value)}
              onKeyDown={(e) => { if (e.key === 'Enter' && !e.shiftKey) { e.preventDefault(); handleSubmit() } }}
              onFocus={() => setIsFocused(true)}
              onBlur={() => setTimeout(() => setIsFocused(false), 150)}
              disabled={isLoading}
              className="flex-1 bg-transparent text-(length:--font-size-small) text-foreground placeholder:text-muted/50 focus:outline-none disabled:opacity-50 resize-none px-4 pt-4 pb-2"
            />
            <div className="flex items-center justify-between px-3 pb-3">
              <button
                onClick={handleCreateBlank}
                disabled={isLoading}
                className="flex-none text-muted hover:text-foreground transition-colors disabled:opacity-40"
                title="Start from scratch"
              >
                <IconPlusLarge size={18} />
              </button>
              <button
                onClick={handleSubmit}
                disabled={!prompt.trim() || isLoading}
                className="flex-none h-8 w-8 rounded-full flex items-center justify-center bg-foreground text-background disabled:opacity-30 disabled:cursor-not-allowed hover:opacity-80 transition-opacity duration-(--speed-quick)"
              >
                {isLoading ? (
                  <IconLoader size={16} className="animate-spin" />
                ) : (
                  <IconArrowUp size={16} />
                )}
              </button>
            </div>
          </Card>

          {/* Suggestions dropdown */}
          {!isLoading && isFocused && filteredSuggestions.length > 0 && (
            <div className="mt-2 ml-4 mr-4">
              {filteredSuggestions.map((suggestion) => (
                <button
                  key={suggestion}
                  onMouseDown={() => handleSuggestionClick(suggestion)}
                  className="w-full text-left px-2 py-3 text-(length:--font-size-small) text-muted hover:text-foreground transition-colors border-b border-border/40 last:border-b-0"
                >
                  <span className="font-medium text-foreground">{prompt}</span>
                  {suggestion.toLowerCase().includes(prompt.toLowerCase()) && (
                    <span>{suggestion.slice(suggestion.toLowerCase().indexOf(prompt.toLowerCase()) + prompt.length)}</span>
                  )}
                </button>
              ))}
            </div>
          )}
        </div>

      </div>
    </div>
  )
}
