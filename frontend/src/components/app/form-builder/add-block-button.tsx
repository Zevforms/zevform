'use client'

import { useState } from 'react'
import { useFormBuilder } from '@/store/form-builder'
import { Button } from '@/components/ui/button'
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from '@/components/ui/popover'
import { Separator } from '@/components/ui/separator'
import { Input } from '@/components/ui/input'
import { IconPlusLarge, IconText1, IconAlignmentLeft, IconEmail1, IconHashtag, IconPhone, IconChainLink1, IconBulletList, IconCheckmark1, IconChevronBottom, IconStar, IconSettingsSliderVer, IconCalendar1, IconThumbsUp, IconEmojiSmiley, IconBubbleDots, IconCloudUpload, IconPencil, IconCanvasGrid, IconSortArrowUpDown, IconCreditCard1, IconMapPin, IconGauge, IconCalculator, IconImages1, IconColorPicker, IconClock, IconEmojiGrinning, IconFileText, IconPlay, IconCode, IconPassword, IconFlag1, IconForwards10s } from '@central-icons-react/round-outlined-radius-3-stroke-1.5'
import type { QuestionType } from '@/types/database'

const questionTypes: { type: QuestionType; label: string; icon: React.ReactNode; category: string }[] = [
  // Text inputs
  { type: 'short_text', label: 'Short Text', icon: <IconText1 className="h-4 w-4" />, category: 'Text' },
  { type: 'long_text', label: 'Long Text', icon: <IconAlignmentLeft className="h-4 w-4" />, category: 'Text' },
  { type: 'email', label: 'Email', icon: <IconEmail1 className="h-4 w-4" />, category: 'Text' },
  { type: 'number', label: 'Number', icon: <IconHashtag className="h-4 w-4" />, category: 'Text' },
  { type: 'phone', label: 'Phone', icon: <IconPhone className="h-4 w-4" />, category: 'Text' },
  { type: 'url', label: 'Website', icon: <IconChainLink1 className="h-4 w-4" />, category: 'Text' },
  { type: 'address', label: 'Address', icon: <IconMapPin className="h-4 w-4" />, category: 'Text' },
  // Choice
  { type: 'multiple_choice', label: 'Multiple Choice', icon: <IconBulletList className="h-4 w-4" />, category: 'Choice' },
  { type: 'checkbox', label: 'Checkboxes', icon: <IconCheckmark1 className="h-4 w-4" />, category: 'Choice' },
  { type: 'dropdown', label: 'Dropdown', icon: <IconChevronBottom className="h-4 w-4" />, category: 'Choice' },
  { type: 'yes_no', label: 'Yes / No', icon: <IconThumbsUp className="h-4 w-4" />, category: 'Choice' },
  { type: 'picture_choice', label: 'Picture Choice', icon: <IconImages1 className="h-4 w-4" />, category: 'Choice' },
  { type: 'ranking', label: 'Ranking', icon: <IconSortArrowUpDown className="h-4 w-4" />, category: 'Choice' },
  { type: 'matrix', label: 'Matrix / Grid', icon: <IconCanvasGrid className="h-4 w-4" />, category: 'Choice' },
  { type: 'country_picker', label: 'Country Picker', icon: <IconFlag1 className="h-4 w-4" />, category: 'Choice' },
  // Rating
  { type: 'rating', label: 'Rating', icon: <IconStar className="h-4 w-4" />, category: 'Rating' },
  { type: 'scale', label: 'Scale', icon: <IconSettingsSliderVer className="h-4 w-4" />, category: 'Rating' },
  { type: 'slider', label: 'Slider', icon: <IconGauge className="h-4 w-4" />, category: 'Rating' },
  { type: 'nps', label: 'NPS Score', icon: <IconGauge className="h-4 w-4" />, category: 'Rating' },
  { type: 'opinion_scale', label: 'Opinion Scale', icon: <IconEmojiGrinning className="h-4 w-4" />, category: 'Rating' },
  // Other
  { type: 'date', label: 'Date', icon: <IconCalendar1 className="h-4 w-4" />, category: 'Other' },
  { type: 'time', label: 'Time', icon: <IconClock className="h-4 w-4" />, category: 'Other' },
  { type: 'file_upload', label: 'File Upload', icon: <IconCloudUpload className="h-4 w-4" />, category: 'Other' },
  { type: 'signature', label: 'Signature', icon: <IconPencil className="h-4 w-4" />, category: 'Other' },
  { type: 'color_picker', label: 'Color Picker', icon: <IconColorPicker className="h-4 w-4" />, category: 'Other' },
  { type: 'code_input', label: 'Code Input', icon: <IconCode className="h-4 w-4" />, category: 'Other' },
  { type: 'password', label: 'Password', icon: <IconPassword className="h-4 w-4" />, category: 'Other' },
  { type: 'payment', label: 'Payment', icon: <IconCreditCard1 className="h-4 w-4" />, category: 'Other' },
  { type: 'calculator', label: 'Calculator', icon: <IconCalculator className="h-4 w-4" />, category: 'Other' },
  { type: 'legal', label: 'Legal / Consent', icon: <IconFileText className="h-4 w-4" />, category: 'Other' },
  // Screens
  { type: 'welcome', label: 'Welcome Screen', icon: <IconEmojiSmiley className="h-4 w-4" />, category: 'Screens' },
  { type: 'statement', label: 'Statement', icon: <IconAlignmentLeft className="h-4 w-4" />, category: 'Screens' },
  { type: 'video', label: 'Video', icon: <IconPlay className="h-4 w-4" />, category: 'Screens' },
  { type: 'thank_you', label: 'Thank You', icon: <IconBubbleDots className="h-4 w-4" />, category: 'Screens' },
  { type: 'redirect', label: 'Redirect', icon: <IconForwards10s className="h-4 w-4" />, category: 'Screens' },
]

const categories = ['Text', 'Choice', 'Rating', 'Other', 'Screens']

interface AddBlockButtonProps {
  variant?: 'full' | 'icon'
}

export function AddBlockButton({ variant = 'full' }: AddBlockButtonProps) {
  const { addQuestion } = useFormBuilder()
  const [open, setOpen] = useState(false)
  const [query, setQuery] = useState('')

  const handleAddQuestion = (type: QuestionType) => {
    addQuestion(type)
    setOpen(false)
    setQuery('')
  }

  const filtered = query.trim()
    ? questionTypes.filter((q) => q.label.toLowerCase().includes(query.trim().toLowerCase()))
    : questionTypes
  const visibleCategories = categories.filter((c) => filtered.some((q) => q.category === c))

  return (
    <Popover open={open} onOpenChange={(o) => { setOpen(o); if (!o) setQuery('') }}>
      <PopoverTrigger asChild>
        {variant === 'icon' ? (
          <Button variant="ghost" size="icon" className="h-6 w-6">
            <IconPlusLarge className="h-3.5 w-3.5" />
          </Button>
        ) : (
          <Button variant="outline" size="sm" className="w-full gap-2">
            <IconPlusLarge className="h-4 w-4" />
            Add Block
          </Button>
        )}
      </PopoverTrigger>
      <PopoverContent className="w-72 p-0" align="start">
        <div className="p-2 border-b border-border/40">
          <Input
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search block types..."
            className="h-8 text-[13px]"
            autoFocus
          />
        </div>
        <div className="max-h-100 overflow-y-auto">
          {visibleCategories.length === 0 && (
            <p className="px-3 py-6 text-center text-[12px] text-muted">No block types match</p>
          )}
          {visibleCategories.map((category, categoryIndex) => (
            <div key={category}>
              <div className="px-3 py-2 sticky top-0 bg-overlay">
                <span className="text-xs font-medium text-muted uppercase tracking-wider">
                  {category}
                </span>
              </div>
              <div className="px-1 pb-1">
                {filtered
                  .filter((q) => q.category === category)
                  .map((questionType) => (
                    <button
                      key={questionType.type}
                      className="w-full flex items-center gap-3 px-3 py-1.5 rounded-lg text-[13px] hover:bg-default/60 transition-colors text-left"
                      onClick={() => handleAddQuestion(questionType.type)}
                    >
                      <span className="text-muted/70">{questionType.icon}</span>
                      <span>{questionType.label}</span>
                    </button>
                  ))}
              </div>
              {categoryIndex !== visibleCategories.length - 1 && <Separator />}
            </div>
          ))}
        </div>
      </PopoverContent>
    </Popover>
  )
}
