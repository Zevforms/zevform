'use client'

import { useFormBuilder } from '@/store/form-builder'
import { Button } from '@/components/ui/button'
import { Separator } from '@/components/ui/separator'
import { ScrollArea } from '@/components/ui/scroll-area'
import { IconText1, IconAlignmentLeft, IconEmail1, IconHashtag, IconPhone, IconChainLink1, IconBulletList, IconCheckmark1, IconChevronBottom, IconStar, IconSettingsSliderVer, IconCalendar1, IconThumbsUp, IconEmojiSmiley, IconBubbleDots, IconCloudUpload } from '@central-icons-react/round-outlined-radius-3-stroke-1.5'
import type { QuestionType } from '@/types/database'

const questionTypes: { type: QuestionType; label: string; icon: React.ReactNode; category: string }[] = [
  // Text inputs
  { type: 'short_text', label: 'Short Text', icon: <IconText1 className="h-4 w-4" />, category: 'Text' },
  { type: 'long_text', label: 'Long Text', icon: <IconAlignmentLeft className="h-4 w-4" />, category: 'Text' },
  { type: 'email', label: 'Email', icon: <IconEmail1 className="h-4 w-4" />, category: 'Text' },
  { type: 'number', label: 'Number', icon: <IconHashtag className="h-4 w-4" />, category: 'Text' },
  { type: 'phone', label: 'Phone', icon: <IconPhone className="h-4 w-4" />, category: 'Text' },
  { type: 'url', label: 'Website', icon: <IconChainLink1 className="h-4 w-4" />, category: 'Text' },
  // Choice
  { type: 'multiple_choice', label: 'Multiple Choice', icon: <IconBulletList className="h-4 w-4" />, category: 'Choice' },
  { type: 'checkbox', label: 'Checkboxes', icon: <IconCheckmark1 className="h-4 w-4" />, category: 'Choice' },
  { type: 'dropdown', label: 'Dropdown', icon: <IconChevronBottom className="h-4 w-4" />, category: 'Choice' },
  { type: 'yes_no', label: 'Yes / No', icon: <IconThumbsUp className="h-4 w-4" />, category: 'Choice' },
  // Rating
  { type: 'rating', label: 'Rating', icon: <IconStar className="h-4 w-4" />, category: 'Rating' },
  { type: 'scale', label: 'Scale', icon: <IconSettingsSliderVer className="h-4 w-4" />, category: 'Rating' },
  // Other
  { type: 'date', label: 'Date', icon: <IconCalendar1 className="h-4 w-4" />, category: 'Other' },
  { type: 'file_upload', label: 'File Upload', icon: <IconCloudUpload className="h-4 w-4" />, category: 'Other' },
  // Screens
  { type: 'welcome', label: 'Welcome Screen', icon: <IconEmojiSmiley className="h-4 w-4" />, category: 'Screens' },
  { type: 'thank_you', label: 'Thank You', icon: <IconBubbleDots className="h-4 w-4" />, category: 'Screens' },
]

const categories = ['Text', 'Choice', 'Rating', 'Other', 'Screens']

export function FormBuilderSidebar() {
  const { addQuestion } = useFormBuilder()

  return (
    <aside className="w-64 bg-background border-r border-border flex flex-col">
      <div className="p-4 border-b border-border">
        <h2 className="font-semibold text-sm text-foreground">
          Add Question
        </h2>
      </div>
      <ScrollArea className="flex-1">
        <div className="p-4 space-y-6">
          {categories.map((category) => (
            <div key={category}>
              <h3 className="text-xs font-medium text-muted uppercase tracking-wider mb-2">
                {category}
              </h3>
              <div className="space-y-1">
                {questionTypes
                  .filter((q) => q.category === category)
                  .map((questionType) => (
                    <Button
                      key={questionType.type}
                      variant="ghost"
                      size="sm"
                      className="w-full justify-start"
                      onClick={() => addQuestion(questionType.type)}
                    >
                      {questionType.icon}
                      <span className="ml-2">{questionType.label}</span>
                    </Button>
                  ))}
              </div>
              {category !== 'Screens' && <Separator className="mt-4" />}
            </div>
          ))}
        </div>
      </ScrollArea>
    </aside>
  )
}
