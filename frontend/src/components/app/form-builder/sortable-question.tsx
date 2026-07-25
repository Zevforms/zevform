'use client'

import { useSortable } from '@dnd-kit/sortable'
import { CSS } from '@dnd-kit/utilities'
import { useFormBuilder } from '@/store/form-builder'
import { Button } from '@/components/ui/button'
import { Card } from '@/components/ui/card'
import { Badge } from '@/components/ui/badge'
import { IconChevronGrabberVertical, IconClipboard, IconTrashCan, IconBranch } from '@central-icons-react/round-outlined-radius-3-stroke-1.5'
import { cn } from '@/lib/utils'
import type { Question } from '@/types/database'

interface SortableQuestionProps {
  question: Question
  index: number
  isSelected: boolean
  onSelect: () => void
}

const questionTypeLabels: Record<string, string> = {
  short_text: 'Short Text',
  long_text: 'Long Text',
  email: 'Email',
  number: 'Number',
  phone: 'Phone',
  url: 'Website',
  address: 'Address',
  multiple_choice: 'Multiple Choice',
  checkbox: 'Checkboxes',
  dropdown: 'Dropdown',
  rating: 'Rating',
  scale: 'Scale',
  date: 'Date',
  time: 'Time',
  yes_no: 'Yes / No',
  file_upload: 'File Upload',
  signature: 'Signature',
  matrix: 'Matrix / Grid',
  ranking: 'Ranking',
  slider: 'Slider',
  nps: 'NPS Score',
  payment: 'Payment',
  calculator: 'Calculator',
  picture_choice: 'Picture Choice',
  color_picker: 'Color Picker',
  opinion_scale: 'Opinion Scale',
  legal: 'Legal / Consent',
  statement: 'Statement',
  video: 'Video',
  code_input: 'Code Input',
  password: 'Password',
  country_picker: 'Country Picker',
  redirect: 'Redirect',
  welcome: 'Welcome Screen',
  thank_you: 'Thank You Screen',
}

export function SortableQuestion({
  question,
  index,
  isSelected,
  onSelect,
}: SortableQuestionProps) {
  const { duplicateQuestion, deleteQuestion } = useFormBuilder()
  const {
    attributes,
    listeners,
    setNodeRef,
    transform,
    transition,
    isDragging,
  } = useSortable({ id: question.id })

  const style = {
    transform: CSS.Transform.toString(transform),
    transition,
  }

  return (
    <Card
      ref={setNodeRef}
      style={style}
      className={cn(
        'mb-4 p-4 cursor-pointer transition-all',
        isSelected && 'ring-2 ring-foreground',
        isDragging && 'opacity-50'
      )}
      onClick={onSelect}
    >
      <div className="flex items-start gap-3">
        <button
          className="mt-1 cursor-grab active:cursor-grabbing text-muted hover:text-foreground"
          {...attributes}
          {...listeners}
        >
          <IconChevronGrabberVertical className="h-5 w-5" />
        </button>

        <div className="flex-1 min-w-0">
          <div className="flex items-center gap-2 mb-1">
            <span className="text-xs font-medium text-muted">
              {index + 1}. {questionTypeLabels[question.type]}
            </span>
            {question.required && (
              <span className="text-xs text-danger">*Required</span>
            )}
            {question.logic && question.logic.conditions.length > 0 && (
              <Badge variant="secondary" className="text-[10px] h-4 px-1.5 gap-1">
                <IconBranch className="h-2.5 w-2.5" />
                Logic
              </Badge>
            )}
          </div>
          <h3 className="font-medium text-foreground">
            {question.title || 'Untitled question'}
          </h3>
          {question.description && (
            <p className="text-sm text-muted mt-1">
              {question.description}
            </p>
          )}

          {/* Preview based on question type */}
          {question.type === 'multiple_choice' || question.type === 'checkbox' ? (
            <div className="mt-3 space-y-2">
              {question.properties.options?.slice(0, 3).map((option) => (
                <div
                  key={option.id}
                  className="flex items-center gap-2 text-sm text-muted"
                >
                  {question.type === 'checkbox' ? (
                    <div className="h-4 w-4 rounded border border-border" />
                  ) : (
                    <div className="h-4 w-4 rounded-full border border-border" />
                  )}
                  {option.label}
                </div>
              ))}
              {(question.properties.options?.length || 0) > 3 && (
                <span className="text-xs text-muted">
                  +{(question.properties.options?.length || 0) - 3} more
                </span>
              )}
            </div>
          ) : question.type === 'picture_choice' ? (
            <div className="mt-3 grid grid-cols-3 gap-2">
              {question.properties.imageOptions?.slice(0, 3).map((opt) => (
                <div key={opt.id} className="h-12 rounded bg-default flex items-center justify-center text-xs text-muted">
                  {opt.label || 'Image'}
                </div>
              ))}
            </div>
          ) : question.type === 'dropdown' ? (
            <div className="mt-3">
              <div className="flex items-center justify-between px-3 py-2 rounded border border-border text-sm text-muted">
                Select an option
                <span className="text-xs">▼</span>
              </div>
            </div>
          ) : question.type === 'rating' ? (
            <div className="mt-3 flex gap-1">
              {Array.from({ length: question.properties.max || 5 }).map((_, i) => (
                <div key={i} className="h-6 w-6 rounded bg-default" />
              ))}
            </div>
          ) : question.type === 'scale' ? (
            <div className="mt-3 flex gap-1">
              {Array.from({ length: (question.properties.max || 10) - (question.properties.min || 1) + 1 }).map((_, i) => (
                <div key={i} className="h-7 flex-1 rounded bg-default flex items-center justify-center text-xs text-muted">
                  {(question.properties.min || 1) + i}
                </div>
              ))}
            </div>
          ) : question.type === 'opinion_scale' ? (
            <div className="mt-3 flex gap-2">
              {(question.properties.emojis || ['😡', '😕', '😐', '🙂', '😍']).map((emoji, i) => (
                <div key={i} className="h-8 flex-1 rounded bg-default flex items-center justify-center text-base">
                  {emoji}
                </div>
              ))}
            </div>
          ) : question.type === 'nps' ? (
            <div className="mt-3 flex gap-0.5">
              {Array.from({ length: 11 }).map((_, i) => (
                <div key={i} className="h-7 flex-1 rounded bg-default flex items-center justify-center text-[10px] text-muted">
                  {i}
                </div>
              ))}
            </div>
          ) : question.type === 'slider' ? (
            <div className="mt-3 flex items-center gap-2">
              <span className="text-xs text-muted">{question.properties.min || 0}</span>
              <div className="flex-1 h-2 rounded-full bg-default relative">
                <div className="absolute left-1/2 top-1/2 -translate-x-1/2 -translate-y-1/2 h-4 w-4 rounded-full bg-foreground/30" />
              </div>
              <span className="text-xs text-muted">{question.properties.max || 100}</span>
            </div>
          ) : question.type === 'yes_no' ? (
            <div className="mt-3 flex gap-2">
              <div className="px-4 py-2 rounded bg-default text-sm">Yes</div>
              <div className="px-4 py-2 rounded bg-default text-sm">No</div>
            </div>
          ) : question.type === 'date' ? (
            <div className="mt-3">
              <div className="flex items-center px-3 py-2 rounded border border-border text-sm text-muted">
                MM / DD / YYYY
              </div>
            </div>
          ) : question.type === 'time' ? (
            <div className="mt-3">
              <div className="flex items-center px-3 py-2 rounded border border-border text-sm text-muted">
                {question.properties.timeFormat === '24h' ? 'HH : MM' : 'HH : MM AM/PM'}
              </div>
            </div>
          ) : question.type === 'short_text' || question.type === 'email' || question.type === 'phone' || question.type === 'url' || question.type === 'number' ? (
            <div className="mt-3">
              <div className="px-3 py-2 rounded border border-border text-sm text-muted">
                {question.properties.placeholder || 'Type your answer here...'}
              </div>
            </div>
          ) : question.type === 'long_text' ? (
            <div className="mt-3">
              <div className="px-3 py-2 h-14 rounded border border-border text-sm text-muted">
                {question.properties.placeholder || 'Type your answer here...'}
              </div>
            </div>
          ) : question.type === 'file_upload' ? (
            <div className="mt-3">
              <div className="flex items-center justify-center px-3 py-4 rounded border border-dashed border-border text-sm text-muted">
                Click or drag to upload
              </div>
            </div>
          ) : question.type === 'signature' ? (
            <div className="mt-3">
              <div className="flex items-center justify-center px-3 py-6 rounded border border-dashed border-border text-sm text-muted">
                Draw signature here
              </div>
            </div>
          ) : question.type === 'matrix' ? (
            <div className="mt-3 grid grid-cols-4 gap-1">
              {[' ', 'A', 'B', 'C', 'R1', '○', '○', '○', 'R2', '○', '○', '○'].map((cell, i) => (
                <div key={i} className="h-6 rounded bg-default flex items-center justify-center text-[10px] text-muted">
                  {cell}
                </div>
              ))}
            </div>
          ) : question.type === 'ranking' ? (
            <div className="mt-3 space-y-1">
              {(question.properties.options?.slice(0, 3) || []).map((opt, i) => (
                <div key={opt.id} className="flex items-center gap-2 px-2 py-1.5 rounded bg-default text-sm text-muted">
                  <span className="text-xs font-medium">{i + 1}.</span> {opt.label}
                </div>
              ))}
            </div>
          ) : question.type === 'address' ? (
            <div className="mt-3 space-y-1.5">
              <div className="px-3 py-1.5 rounded border border-border text-xs text-muted">Street address</div>
              <div className="flex gap-1.5">
                <div className="flex-1 px-3 py-1.5 rounded border border-border text-xs text-muted">City</div>
                <div className="flex-1 px-3 py-1.5 rounded border border-border text-xs text-muted">State</div>
              </div>
            </div>
          ) : question.type === 'payment' ? (
            <div className="mt-3">
              <div className="flex items-center justify-center px-3 py-3 rounded bg-default text-sm text-muted">
                💳 Payment
              </div>
            </div>
          ) : question.type === 'calculator' ? (
            <div className="mt-3">
              <div className="flex items-center justify-center px-3 py-3 rounded bg-default text-sm text-muted font-mono">
                = Calculated value
              </div>
            </div>
          ) : question.type === 'color_picker' ? (
            <div className="mt-3 flex gap-1.5">
              {(question.properties.presetColors || ['#ef4444', '#f97316', '#eab308', '#22c55e', '#3b82f6', '#8b5cf6']).slice(0, 6).map((color, i) => (
                <div key={i} className="h-6 w-6 rounded-full border border-border" style={{ backgroundColor: color }} />
              ))}
            </div>
          ) : question.type === 'legal' ? (
            <div className="mt-3 flex items-start gap-2">
              <div className="h-4 w-4 mt-0.5 rounded border border-border shrink-0" />
              <span className="text-sm text-muted">{question.properties.consentText || 'I agree to the terms'}</span>
            </div>
          ) : question.type === 'statement' ? (
            <div className="mt-3">
              <div className="px-4 py-2 rounded bg-default text-sm text-muted inline-block">
                {question.properties.buttonText || 'Continue'}
              </div>
            </div>
          ) : question.type === 'video' ? (
            <div className="mt-3">
              <div className="flex items-center justify-center px-3 py-6 rounded bg-default text-muted">
                ▶ Video
              </div>
            </div>
          ) : question.type === 'code_input' ? (
            <div className="mt-3">
              <div className="px-3 py-2 rounded bg-zinc-900 text-xs text-zinc-400 font-mono">
                {'// ' + (question.properties.language || 'javascript')}
              </div>
            </div>
          ) : question.type === 'password' ? (
            <div className="mt-3">
              <div className="px-3 py-2 rounded border border-border text-sm text-muted tracking-widest">
                ••••••••
              </div>
            </div>
          ) : question.type === 'country_picker' ? (
            <div className="mt-3">
              <div className="flex items-center justify-between px-3 py-2 rounded border border-border text-sm text-muted">
                🌍 Select a country
                <span className="text-xs">▼</span>
              </div>
            </div>
          ) : question.type === 'redirect' ? (
            <div className="mt-3">
              <div className="px-3 py-2 rounded bg-default text-sm text-muted">
                ↗ Redirect to URL
              </div>
            </div>
          ) : question.type === 'welcome' || question.type === 'thank_you' ? (
            <div className="mt-3">
              <div className="px-4 py-2 rounded bg-default text-sm text-muted inline-block">
                {question.properties.buttonText || (question.type === 'welcome' ? 'Start' : 'Done')}
              </div>
            </div>
          ) : null}
        </div>

        <div className="flex items-center gap-1" onClick={(e) => e.stopPropagation()}>
          <Button
            variant="ghost"
            size="icon"
            className="h-8 w-8"
            onClick={() => duplicateQuestion(question.id)}
          >
            <IconClipboard className="h-4 w-4" />
          </Button>
          <Button
            variant="ghost"
            size="icon"
            className="h-8 w-8 text-danger hover:text-danger/80"
            onClick={() => deleteQuestion(question.id)}
          >
            <IconTrashCan className="h-4 w-4" />
          </Button>
        </div>
      </div>
    </Card>
  )
}
