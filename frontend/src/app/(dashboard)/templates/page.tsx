'use client'

import { useState } from 'react'
import { useRouter } from 'next/navigation'
import { IconPlusLarge, IconSparkle, IconBubbleDots, IconChart1, IconEmail1, IconTicket, IconShoppingBag1, IconBrain, IconBlocks, IconCirclePerson, IconStar } from '@central-icons-react/round-outlined-radius-3-stroke-1.5'
import { Button } from '@/components/ui/button'
import { formTemplates, templateCategories, type FormTemplate, type TemplateIconName } from '@/lib/templates'
import { TemplatePreviewModal } from '@/components/app/templates/template-preview-modal'
import { forms as formsApi } from '@/lib/api'
import { useWorkspace } from '@/store/workspace'
import { toast } from '@heroui/react'

// Icon mapping for dynamic rendering
const iconMap: Record<TemplateIconName, React.ComponentType<{ className?: string; size?: string | number }>> = {
  IconBlocks,
  IconBubbleDots,
  IconChart1,
  IconEmail1,
  IconTicket,
  IconShoppingBag1,
  IconBrain,
}

const templateIconMap: Record<FormTemplate['icon'], React.ComponentType<{ className?: string; size?: string | number }>> = {
  IconBubbleDots,
  IconChart1,
  IconEmail1,
  IconTicket,
  IconShoppingBag1,
  IconBrain,
  IconCirclePerson,
}

export default function TemplatesPage() {
  const [selectedCategory, setSelectedCategory] = useState('all')
  const [creatingId, setCreatingId] = useState<string | null>(null)
  const [isCreatingBlank, setIsCreatingBlank] = useState(false)
  const [previewTemplate, setPreviewTemplate] = useState<FormTemplate | null>(null)
  const router = useRouter()
  const { activeWorkspace } = useWorkspace()

  const filteredTemplates = formTemplates.filter(template => {
    return selectedCategory === 'all' || template.category === selectedCategory
  })

  const handleUseTemplate = async (template: FormTemplate) => {
    if (!activeWorkspace) {
      toast.danger('Please select a workspace first')
      return
    }

    setCreatingId(template.id)

    try {
      const data = await formsApi.create({
        workspace_id: activeWorkspace.id,
        title: template.name,
        description: template.description,
        questions: template.questions,
        is_published: false,
      })

      toast.success('Form created from template')
      router.push(`/forms/${data.id}/edit`)
    } catch (error) {
      console.error('Error creating form:', error)
      toast.danger('Failed to create form')
    } finally {
      setCreatingId(null)
    }
  }

  const handleStartFromScratch = async () => {
    if (!activeWorkspace) {
      toast.danger('Please select a workspace first')
      return
    }

    setIsCreatingBlank(true)

    try {
      const data = await formsApi.create({
        workspace_id: activeWorkspace.id,
        title: 'Untitled Form',
        description: '',
        questions: [
          {
            id: 'welcome',
            type: 'welcome',
            title: 'Welcome',
            description: 'This is the start of your form',
            required: false,
            properties: { buttonText: 'Start' }
          }
        ],
        is_published: false,
      })

      toast.success('Form created')
      router.push(`/forms/${data.id}/edit`)
    } catch (error) {
      console.error('Error creating form:', error)
      toast.danger('Failed to create form')
    } finally {
      setIsCreatingBlank(false)
    }
  }

  return (
    <div className="overflow-auto h-full">
      <div className="space-y-5">
        {/* Page Header */}
        <div className="flex items-center justify-between gap-4">
          <div>
            <h1 className="text-2xl font-semibold tracking-tight">Templates</h1>
            <p className="text-[13px] text-muted/70 mt-1">
              {formTemplates.length} pre-built templates to get started fast
            </p>
          </div>
          <Button
            size="sm"
            className="h-8 text-[12px] gap-1.5 rounded-lg px-3"
            onClick={handleStartFromScratch}
            disabled={isCreatingBlank}
          >
            {isCreatingBlank ? (
              <span className="w-3.5 h-3.5 border-2 border-current border-t-transparent rounded-full animate-spin" />
            ) : (
              <IconPlusLarge className="h-3.5 w-3.5" />
            )}
            Blank form
          </Button>
        </div>

        {/* Category Pills */}
        <div className="flex flex-wrap gap-1.5">
          {templateCategories.map(category => {
            const IconComponent = iconMap[category.icon]
            const isActive = selectedCategory === category.id
            return (
              <button
                key={category.id}
                onClick={() => setSelectedCategory(category.id)}
                className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full text-[11px] font-medium transition-colors ${
                  isActive
                    ? 'bg-foreground text-background'
                    : 'bg-white dark:bg-surface border border-border/50 text-muted hover:text-foreground hover:border-border'
                }`}
              >
                <IconComponent className="w-3 h-3" />
                <span>{category.name}</span>
              </button>
            )
          })}
        </div>

        {/* Templates Grid */}
        {filteredTemplates.length === 0 ? (
          <div className="border border-border/40 rounded-2xl bg-white dark:bg-surface overflow-hidden w-full">
            <div className="flex flex-col items-center justify-center py-16">
              <div className="w-12 h-12 rounded-2xl bg-default/50 flex items-center justify-center mb-4">
                <IconSparkle className="w-5 h-5 text-muted/40" />
              </div>
              <p className="font-semibold text-[15px] tracking-tight mb-1">No templates found</p>
              <p className="text-muted/60 text-[13px]">
                Try selecting a different category
              </p>
            </div>
          </div>
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5">
            {filteredTemplates.map((template) => {
              const welcomeQ = template.questions.find(q => q.type === 'welcome')
              const formQuestions = template.questions.filter(q => q.type !== 'welcome' && q.type !== 'thank_you')
              return (
                <div
                  key={template.id}
                  className="group flex flex-col cursor-pointer"
                  onClick={() => setPreviewTemplate(template)}
                >
                  {/* Form Preview Card */}
                  <div className="relative rounded-2xl border border-border/40 bg-default/20 hover:border-border/60 hover:shadow-sm transition-all overflow-hidden aspect-4/3">
                    {/* Centered scaled form */}
                    <div className="absolute inset-0 flex items-start justify-center pt-6 px-6 pointer-events-none">
                      <div className="w-[75%] origin-top" style={{ transform: 'scale(0.55)', width: '136%', marginLeft: '-18%', marginRight: '-18%' }}>
                        <div className="bg-white dark:bg-surface rounded-xl border border-border/30 shadow-xs p-6 space-y-3.5">
                          {/* Form Title */}
                          <h3 className="font-semibold text-[16px] tracking-tight leading-tight">
                            {template.name.replace(' Template', '').replace(' Form', ' form')}
                          </h3>
                          {/* Welcome description */}
                          {welcomeQ?.description && (
                            <p className="text-[11px] text-muted/60 leading-relaxed">
                              {welcomeQ.description}
                            </p>
                          )}
                          {/* Mock form fields */}
                          {formQuestions.slice(0, 5).map((q) => (
                            <div key={q.id} className="space-y-1">
                              <label className="text-[10px] font-medium text-foreground/70">{q.title}</label>
                              {q.type === 'rating' || q.type === 'nps' ? (
                                <div className="flex gap-0.5">
                                  {[1,2,3,4,5].map(s => (
                                    <IconStar key={s} className="w-3.5 h-3.5 text-muted/25" />
                                  ))}
                                </div>
                              ) : q.type === 'long_text' ? (
                                <div className="h-10 rounded-md border border-border/40 bg-default/20" />
                              ) : q.type === 'multiple_choice' || q.type === 'checkbox' || q.type === 'dropdown' ? (
                                <div className="space-y-1">
                                  {(q.properties?.options || (q.properties as Record<string, unknown>)?.choices as Array<string | { label: string; value: string }> || []).slice(0, 3).map((opt: string | { label: string; value: string }, i: number) => (
                                    <div key={i} className="flex items-center gap-1.5">
                                      <div className={`w-3 h-3 rounded-${q.type === 'checkbox' ? 'sm' : 'full'} border border-border/50`} />
                                      <span className="text-[9px] text-muted/50">{typeof opt === 'string' ? opt : opt.label}</span>
                                    </div>
                                  ))}
                                </div>
                              ) : q.type === 'yes_no' ? (
                                <div className="flex gap-1.5">
                                  <div className="px-3 py-1 rounded-md border border-border/40 text-[9px] text-muted/50">Yes</div>
                                  <div className="px-3 py-1 rounded-md border border-border/40 text-[9px] text-muted/50">No</div>
                                </div>
                              ) : q.type === 'scale' || q.type === 'slider' ? (
                                <div className="h-1.5 rounded-full bg-border/30 mt-1" />
                              ) : (
                                <div className="h-7 rounded-md border border-border/40 bg-default/20" />
                              )}
                            </div>
                          ))}
                          {/* Submit button */}
                          <div className="pt-1">
                            <div className="inline-flex items-center gap-1 px-3 py-1.5 rounded-md bg-foreground text-background text-[9px] font-medium">
                              Submit →
                            </div>
                          </div>
                        </div>
                      </div>
                    </div>
                    {/* Fade overlay at bottom */}
                    <div className="absolute bottom-0 left-0 right-0 h-16 bg-linear-to-t from-muted/40 to-transparent" />
                    {/* Hover actions */}
                    <div className="absolute top-3 right-3 flex items-center gap-1 opacity-0 group-hover:opacity-100 transition-opacity" onClick={(e) => e.stopPropagation()}>
                      <Button
                        size="sm"
                        className="h-7 text-[11px] gap-1 px-2.5 shadow-sm"
                        onClick={() => handleUseTemplate(template)}
                        disabled={creatingId === template.id}
                      >
                        {creatingId === template.id ? (
                          <span className="w-3 h-3 border-2 border-current border-t-transparent rounded-full animate-spin" />
                        ) : (
                          <IconPlusLarge className="w-3 h-3" />
                        )}
                        Use
                      </Button>
                    </div>
                  </div>
                  {/* Template Name */}
                  <p className="font-medium text-[13px] mt-2.5 px-0.5 truncate">{template.name}</p>
                </div>
              )
            })}
          </div>
        )}

        {/* Preview Modal */}
        <TemplatePreviewModal 
          template={previewTemplate}
          open={!!previewTemplate}
          onOpenChange={(open) => !open && setPreviewTemplate(null)}
          onUseTemplate={(template) => {
            setPreviewTemplate(null)
            handleUseTemplate(template)
          }}
          isCreating={!!creatingId}
        />
      </div>
    </div>
  )
}
