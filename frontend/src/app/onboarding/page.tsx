'use client'

import { useState } from 'react'
import { useRouter } from 'next/navigation'
import Image from 'next/image'
import { auth, workspaces as workspacesApi, forms as formsApi } from '@/lib/api'
import { Button } from '@/components/ui/button'
import { toast } from '@heroui/react'
import { IconTarget, IconChart1, IconRobot, IconServer, IconLoader } from '@central-icons-react/round-outlined-radius-3-stroke-1.5'
import { cn } from '@/lib/utils'

const intents = [
  {
    id: 'lead_gen',
    label: 'Lead Generation',
    description: 'Capture leads, signups, and contact info',
    icon: IconTarget,
  },
  {
    id: 'survey',
    label: 'Surveys & Feedback',
    description: 'Collect opinions, ratings, and insights',
    icon: IconChart1,
  },
  {
    id: 'agent',
    label: 'Agent Workflows',
    description: 'Power AI agents with structured data',
    icon: IconRobot,
  },
  {
    id: 'data',
    label: 'Data Collection',
    description: 'Orders, registrations, and applications',
    icon: IconServer,
  },
]

// Map intents to template IDs for AI suggestion
const intentTemplateMap: Record<string, string[]> = {
  lead_gen: ['contact-form', 'newsletter-signup', 'demo-request', 'quote-request'],
  survey: ['customer-feedback', 'product-survey', 'employee-satisfaction', 'nps-survey', 'pulse-survey'],
  agent: ['feature-request', 'bug-report', 'service-request', 'tech-support'],
  data: ['order-form', 'event-registration', 'job-application', 'appointment-booking'],
}

export default function OnboardingPage() {
  const [selectedIntent, setSelectedIntent] = useState<string | null>(null)
  const [isCreating, setIsCreating] = useState(false)
  const router = useRouter()

  const handleContinue = async () => {
    if (!selectedIntent) return
    setIsCreating(true)

    try {
      const user = await auth.me()
      if (!user) {
        router.push('/login')
        return
      }

      // Get user's workspaces
      const wsData = await workspacesApi.list()
      const workspaces = wsData?.workspaces || wsData || []
      const workspaceId = workspaces[0]?.id

      // Pick the first template from the intent map
      const templateIds = intentTemplateMap[selectedIntent] || intentTemplateMap.lead_gen
      const templateId = templateIds[0]

      // Fetch the template
      const { formTemplates } = await import('@/lib/templates')
      const template = formTemplates.find(t => t.id === templateId)

      if (!template) {
        toast.danger('Template not found')
        setIsCreating(false)
        return
      }

      // Create form from template via API
      const data = await formsApi.create({
        title: template.name,
        description: template.description,
        questions: template.questions,
        is_published: false,
        ...(workspaceId ? { workspace_id: workspaceId } : {}),
      })

      if (!data) throw new Error('No data returned')

      // Mark onboarding as completed
      localStorage.setItem('zevform_onboarded', 'true')
      localStorage.setItem('zevform_intent', selectedIntent)

      toast.success('Your form is ready!')
      router.push(`/forms/${data.id}/edit`)
    } catch (error) {
      console.error('Onboarding error:', error)
      toast.danger('Something went wrong. Please try again.')
      setIsCreating(false)
    }
  }

  const handleSkip = () => {
    localStorage.setItem('zevform_onboarded', 'true')
    router.push('/home')
  }

  return (
    <div className="min-h-screen flex items-center justify-center bg-background p-4">
      <div className="w-full max-w-lg">
        {/* Logo */}
        <div className="flex justify-center mb-8">
          <Image src="/logo.svg" alt="Zevform" width={48} height={48} className="w-12 h-12" />
        </div>

        {/* Intent question */}
        <div className="text-center mb-8">
          <h1 className="text-2xl font-bold text-foreground mb-2">
            What will you use Zevform for?
          </h1>
          <p className="text-sm text-muted">
            We&apos;ll set up a starter template so you can publish in 1 click.
          </p>
        </div>

        {/* Options */}
        <div className="space-y-3 mb-8">
          {intents.map((intent) => (
            <button
              key={intent.id}
              onClick={() => setSelectedIntent(intent.id)}
              className={cn(
                'w-full flex items-center gap-4 p-4 rounded-2xl border text-left transition-all',
                selectedIntent === intent.id
                  ? 'border-accent bg-accent/5 ring-1 ring-accent'
                  : 'border-border hover:border-border/80 hover:bg-default/50'
              )}
            >
              <div className={cn(
                'h-10 w-10 rounded-lg flex items-center justify-center shrink-0',
                selectedIntent === intent.id ? 'bg-accent/10' : 'bg-default'
              )}>
                <intent.icon 
                  className={cn(
                    'h-5 w-5',
                    selectedIntent === intent.id ? 'text-accent' : 'text-muted'
                  )}
                />
              </div>
              <div>
                <p className="font-medium text-foreground text-sm">{intent.label}</p>
                <p className="text-xs text-muted">{intent.description}</p>
              </div>
            </button>
          ))}
        </div>

        {/* Actions */}
        <div className="space-y-3">
          <Button
            className="w-full h-10 rounded-xl text-[13px] bg-foreground text-background hover:bg-foreground/90"
            onClick={handleContinue}
            disabled={!selectedIntent || isCreating}
          >
            {isCreating ? (
              <>
                <IconLoader className="mr-2 h-4 w-4 animate-spin" />
                Creating your form...
              </>
            ) : (
              'Continue'
            )}
          </Button>
          <button
            onClick={handleSkip}
            className="w-full text-center text-sm text-muted hover:text-foreground transition-colors py-2"
          >
            Skip for now
          </button>
        </div>
      </div>
    </div>
  )
}
