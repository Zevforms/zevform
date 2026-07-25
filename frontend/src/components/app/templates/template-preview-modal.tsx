'use client'

import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog'
import { Button } from '@/components/ui/button'
import { ScrollArea } from '@/components/ui/scroll-area'
import { IconPlusLarge, IconStar } from '@central-icons-react/round-outlined-radius-3-stroke-1.5'
import type { FormTemplate } from '@/lib/templates'

interface TemplatePreviewModalProps {
  template: FormTemplate | null
  open: boolean
  onOpenChange: (open: boolean) => void
  onUseTemplate: (template: FormTemplate) => void
  isCreating?: boolean
}

export function TemplatePreviewModal({ 
  template, 
  open, 
  onOpenChange, 
  onUseTemplate,
  isCreating 
}: TemplatePreviewModalProps) {
  if (!template) return null

  const welcomeQ = template.questions.find(q => q.type === 'welcome')
  const thankYouQ = template.questions.find(q => q.type === 'thank_you')
  const formQuestions = template.questions.filter(q => q.type !== 'welcome' && q.type !== 'thank_you')

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-xl max-h-[85vh] flex flex-col p-0 gap-0 rounded-2xl">
        <DialogHeader className="p-5 pb-4 border-b border-border/50">
          <div className="min-w-0">
            <DialogTitle className="text-[15px] font-semibold tracking-tight">{template.name}</DialogTitle>
            <p className="text-[12px] text-muted/70 mt-0.5">{template.description}</p>
          </div>
        </DialogHeader>

        <ScrollArea className="flex-1 min-h-0">
          <div className="p-6">
            <div className="bg-default/20 rounded-xl border border-border/30 p-8 space-y-5">
              {/* Form Title */}
              <div className="space-y-1.5">
                <h2 className="font-bold text-xl tracking-tight">
                  {template.name.replace(' Template', '').replace(' Form', ' form')}
                </h2>
                {welcomeQ?.description && (
                  <p className="text-[13px] text-muted/60 leading-relaxed">
                    {welcomeQ.description}
                  </p>
                )}
              </div>

              {/* Form Fields */}
              {formQuestions.map((q) => (
                <div key={q.id} className="space-y-1.5">
                  <label className="text-[13px] font-medium text-foreground/80">
                    {q.title}
                    {q.required && <span className="text-danger ml-0.5">*</span>}
                  </label>
                  {q.type === 'rating' || q.type === 'nps' ? (
                    <div className="flex gap-1">
                      {[1,2,3,4,5].map(s => (
                        <IconStar key={s} className="w-5 h-5 text-muted/25" />
                      ))}
                    </div>
                  ) : q.type === 'long_text' ? (
                    <div className="h-20 rounded-lg border border-border/40 bg-white dark:bg-background" />
                  ) : q.type === 'multiple_choice' || q.type === 'checkbox' || q.type === 'dropdown' ? (
                    <div className="space-y-2 pt-0.5">
                      {(q.properties?.options || (q.properties as Record<string, unknown>)?.choices as Array<string | { label: string; value: string }> || []).map((opt: string | { label: string; value: string }, i: number) => (
                        <div key={i} className="flex items-center gap-2">
                          <div className={`w-4 h-4 rounded-${q.type === 'checkbox' ? 'sm' : 'full'} border border-border/50 shrink-0`} />
                          <span className="text-[12px] text-muted/60">{typeof opt === 'string' ? opt : opt.label}</span>
                        </div>
                      ))}
                    </div>
                  ) : q.type === 'yes_no' ? (
                    <div className="flex gap-2">
                      <div className="px-4 py-2 rounded-lg border border-border/40 text-[12px] text-muted/60 bg-white dark:bg-background">Yes</div>
                      <div className="px-4 py-2 rounded-lg border border-border/40 text-[12px] text-muted/60 bg-white dark:bg-background">No</div>
                    </div>
                  ) : q.type === 'scale' || q.type === 'slider' ? (
                    <div className="h-2 rounded-full bg-border/30 mt-1" />
                  ) : q.type === 'email' ? (
                    <div className="h-10 rounded-lg border border-border/40 bg-white dark:bg-background flex items-center px-3">
                      <span className="text-[12px] text-muted/30">name@example.com</span>
                    </div>
                  ) : q.type === 'phone' ? (
                    <div className="h-10 rounded-lg border border-border/40 bg-white dark:bg-background flex items-center px-3">
                      <span className="text-[12px] text-muted/30">+1 (555) 000-0000</span>
                    </div>
                  ) : q.type === 'date' ? (
                    <div className="h-10 rounded-lg border border-border/40 bg-white dark:bg-background flex items-center px-3">
                      <span className="text-[12px] text-muted/30">MM / DD / YYYY</span>
                    </div>
                  ) : q.type === 'number' ? (
                    <div className="h-10 rounded-lg border border-border/40 bg-white dark:bg-background flex items-center px-3">
                      <span className="text-[12px] text-muted/30">0</span>
                    </div>
                  ) : q.type === 'url' ? (
                    <div className="h-10 rounded-lg border border-border/40 bg-white dark:bg-background flex items-center px-3">
                      <span className="text-[12px] text-muted/30">https://</span>
                    </div>
                  ) : (
                    <div className="h-10 rounded-lg border border-border/40 bg-white dark:bg-background flex items-center px-3">
                      <span className="text-[12px] text-muted/30">Type your answer...</span>
                    </div>
                  )}
                </div>
              ))}

              {/* Submit button */}
              <div className="pt-2">
                <div className="inline-flex items-center gap-1.5 px-5 py-2.5 rounded-lg bg-foreground text-background text-[13px] font-medium">
                  Submit →
                </div>
              </div>

              {/* Thank you note */}
              {thankYouQ && (
                <div className="pt-4 border-t border-border/20">
                  <p className="text-[11px] text-muted/40 uppercase tracking-wider font-medium mb-1">After submission</p>
                  <p className="text-[13px] text-muted/60">{thankYouQ.title}</p>
                </div>
              )}
            </div>
          </div>
        </ScrollArea>

        {/* Footer */}
        <div className="p-4 border-t border-border/50 flex items-center justify-end">
          <Button 
            size="sm" 
            className="h-8 text-[12px] gap-1"
            onClick={() => onUseTemplate(template)}
            disabled={isCreating}
          >
            {isCreating ? (
              <span className="w-3 h-3 border-2 border-current border-t-transparent rounded-full animate-spin" />
            ) : (
              <IconPlusLarge className="w-3.5 h-3.5" />
            )}
            Use Template
          </Button>
        </div>
      </DialogContent>
    </Dialog>
  )
}
