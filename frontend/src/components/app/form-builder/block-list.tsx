'use client'

import { useFormBuilder } from '@/store/form-builder'
import { Button } from '@/components/ui/button'
import { ScrollArea } from '@/components/ui/scroll-area'
import { IconText1, IconAlignmentLeft, IconEmail1, IconHashtag, IconPhone, IconChainLink1, IconBulletList, IconCheckmark1, IconChevronBottom, IconStar, IconSettingsSliderVer, IconCalendar1, IconThumbsUp, IconEmojiSmiley, IconBubbleDots, IconCloudUpload, IconPlusLarge, IconPencil, IconCanvasGrid, IconSortArrowUpDown, IconGauge, IconCreditCard1, IconMapPin, IconCalculator, IconTrashCan, IconImages1, IconColorPicker, IconClock, IconEmojiGrinning, IconFileText, IconPlay, IconCode, IconPassword, IconFlag1, IconForwards10s, IconLayersTwo } from '@central-icons-react/round-outlined-radius-3-stroke-1.5'
import { cn } from '@/lib/utils'
import type { Question, QuestionType } from '@/types/database'
import {
  DndContext,
  closestCenter,
  KeyboardSensor,
  PointerSensor,
  useSensor,
  useSensors,
  DragEndEvent,
} from '@dnd-kit/core'
import {
  SortableContext,
  sortableKeyboardCoordinates,
  verticalListSortingStrategy,
  useSortable,
} from '@dnd-kit/sortable'
import { AddBlockButton } from './add-block-button'
import { CSS } from '@dnd-kit/utilities'

const questionIcons: Record<QuestionType, React.ReactNode> = {
  short_text: <IconText1 className="h-4 w-4" />,
  long_text: <IconAlignmentLeft className="h-4 w-4" />,
  email: <IconEmail1 className="h-4 w-4" />,
  number: <IconHashtag className="h-4 w-4" />,
  phone: <IconPhone className="h-4 w-4" />,
  url: <IconChainLink1 className="h-4 w-4" />,
  multiple_choice: <IconBulletList className="h-4 w-4" />,
  checkbox: <IconCheckmark1 className="h-4 w-4" />,
  dropdown: <IconChevronBottom className="h-4 w-4" />,
  rating: <IconStar className="h-4 w-4" />,
  scale: <IconSettingsSliderVer className="h-4 w-4" />,
  date: <IconCalendar1 className="h-4 w-4" />,
  yes_no: <IconThumbsUp className="h-4 w-4" />,
  file_upload: <IconCloudUpload className="h-4 w-4" />,
  signature: <IconPencil className="h-4 w-4" />,
  matrix: <IconCanvasGrid className="h-4 w-4" />,
  ranking: <IconSortArrowUpDown className="h-4 w-4" />,
  slider: <IconGauge className="h-4 w-4" />,
  nps: <IconGauge className="h-4 w-4" />,
  payment: <IconCreditCard1 className="h-4 w-4" />,
  address: <IconMapPin className="h-4 w-4" />,
  calculator: <IconCalculator className="h-4 w-4" />,
  welcome: <IconEmojiSmiley className="h-4 w-4" />,
  thank_you: <IconBubbleDots className="h-4 w-4" />,
  picture_choice: <IconImages1 className="h-4 w-4" />,
  color_picker: <IconColorPicker className="h-4 w-4" />,
  time: <IconClock className="h-4 w-4" />,
  opinion_scale: <IconEmojiGrinning className="h-4 w-4" />,
  legal: <IconFileText className="h-4 w-4" />,
  statement: <IconAlignmentLeft className="h-4 w-4" />,
  video: <IconPlay className="h-4 w-4" />,
  code_input: <IconCode className="h-4 w-4" />,
  password: <IconPassword className="h-4 w-4" />,
  country_picker: <IconFlag1 className="h-4 w-4" />,
  redirect: <IconForwards10s className="h-4 w-4" />,
}

interface SortableBlockProps {
  question: Question
  index: number
  isSelected: boolean
  onSelect: () => void
  onDelete: () => void
  onDuplicate: () => void
}

function SortableBlock({ question, index, isSelected, onSelect, onDelete, onDuplicate }: SortableBlockProps) {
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

  const displayTitle = question.title || 'Untitled'
  const truncatedTitle = displayTitle.length > 24 ? displayTitle.slice(0, 24) + '...' : displayTitle

  return (
    <div
      ref={setNodeRef}
      style={style}
      className={cn(
        'flex items-center gap-2 px-2 py-1.5 rounded-xl cursor-pointer transition-all group border',
        isSelected
          ? 'bg-white dark:bg-background border-border shadow-none'
          : 'border-transparent hover:bg-default/60',
        isDragging && 'opacity-50'
      )}
      onClick={onSelect}
      {...attributes}
      {...listeners}
    >
      <span
        className={cn(
          'flex h-6 w-6 shrink-0 items-center justify-center rounded-lg text-[10px] font-semibold tabular-nums',
          isSelected ? 'bg-foreground text-background' : 'bg-default/70 text-muted'
        )}
      >
        {index + 1}
      </span>
      <span className={cn('shrink-0', isSelected ? 'text-foreground' : 'text-muted/70')}>
        {questionIcons[question.type]}
      </span>
      <span className="text-[13px] truncate flex-1 min-w-0">
        {truncatedTitle}
      </span>
      {question.required && (
        <span className="text-[11px] text-danger">*</span>
      )}
      <button
        className={cn(
          'shrink-0 opacity-0 group-hover:opacity-100 transition-opacity p-1 rounded-md hover:bg-default text-muted hover:text-foreground',
          isSelected && 'opacity-100'
        )}
        title="Duplicate block"
        onClick={(e) => {
          e.stopPropagation()
          onDuplicate()
        }}
      >
        <IconLayersTwo className="h-3.5 w-3.5" />
      </button>
      <button
        className={cn(
          'shrink-0 opacity-0 group-hover:opacity-100 transition-opacity p-1 rounded-md hover:bg-danger/10 text-muted hover:text-danger',
          isSelected && 'opacity-100'
        )}
        title="Delete block"
        onClick={(e) => {
          e.stopPropagation()
          onDelete()
        }}
      >
        <IconTrashCan className="h-3.5 w-3.5" />
      </button>
    </div>
  )
}

export function BlockList() {
  const { form, reorderQuestions, selectQuestion, selectedQuestionId, deleteQuestion, duplicateQuestion, addQuestion } = useFormBuilder()

  const sensors = useSensors(
    useSensor(PointerSensor, {
      activationConstraint: {
        distance: 8,
      },
    }),
    useSensor(KeyboardSensor, {
      coordinateGetter: sortableKeyboardCoordinates,
    })
  )

  const handleDragEnd = (event: DragEndEvent) => {
    const { active, over } = event
    if (over && active.id !== over.id) {
      reorderQuestions(active.id as string, over.id as string)
    }
  }

  // Separate questions into regular blocks and thank you pages
  const regularBlocks = form.questions.filter(q => q.type !== 'thank_you')
  const thankYouBlocks = form.questions.filter(q => q.type === 'thank_you')

  return (
    <aside className="w-70 min-w-70 bg-white dark:bg-surface border-r border-border/40 flex flex-col h-full overflow-hidden">
      {/* Header */}
      <div className="p-3 border-b border-border/40 shrink-0 flex items-center justify-between">
        <span className="text-[13px] font-medium text-foreground">Blocks</span>
        <AddBlockButton variant="icon" />
      </div>

      {/* Block IconBulletList */}
      <ScrollArea className="flex-1 min-h-0">
        <div className="p-2 space-y-1">
          <DndContext
            sensors={sensors}
            collisionDetection={closestCenter}
            onDragEnd={handleDragEnd}
          >
            <SortableContext
              items={regularBlocks.map((q) => q.id)}
              strategy={verticalListSortingStrategy}
            >
              {regularBlocks.map((question, index) => (
                <SortableBlock
                  key={question.id}
                  question={question}
                  index={index}
                  isSelected={selectedQuestionId === question.id}
                  onSelect={() => selectQuestion(question.id)}
                  onDelete={() => deleteQuestion(question.id)}
                  onDuplicate={() => duplicateQuestion(question.id)}
                />
              ))}
            </SortableContext>
          </DndContext>

          {regularBlocks.length === 0 && (
            <div className="px-3 py-4 text-center">
              <p className="text-[12px] text-muted/70">
                No blocks yet
              </p>
            </div>
          )}
          
          {/* Add Block Button */}
          <div className="pt-2">
            <AddBlockButton />
          </div>
        </div>
      </ScrollArea>

      {/* Thank You Page Section */}
      <div className="border-t border-border/40 shrink-0">
        <div className="p-3 flex items-center justify-between">
          <span className="text-[13px] font-medium text-muted/70">Thank you page</span>
          <Button
            variant="ghost"
            size="icon"
            className="h-6 w-6"
            title="Add thank you page"
            onClick={() => addQuestion('thank_you')}
          >
            <IconPlusLarge className="h-3.5 w-3.5" />
          </Button>
        </div>
        <div className="px-2 pb-2 space-y-1">
          {thankYouBlocks.map((question) => (
            <div
              key={question.id}
              className={cn(
                'flex items-center gap-2 px-3 py-1.5 rounded-xl cursor-pointer transition-all group border',
                selectedQuestionId === question.id
                  ? 'bg-white dark:bg-background border-border'
                  : 'border-transparent hover:bg-default/60'
              )}
              onClick={() => selectQuestion(question.id)}
            >
              <IconBubbleDots className={cn(
                'h-4 w-4 shrink-0',
                selectedQuestionId === question.id
                  ? 'text-foreground'
                  : 'text-muted/70'
              )} />
              <span className="text-[13px] truncate flex-1">
                {question.title || 'Thank you!'}
              </span>
              <button
                className={cn(
                  'shrink-0 opacity-0 group-hover:opacity-100 transition-opacity p-1 rounded-md hover:bg-danger/10 text-muted hover:text-danger',
                  selectedQuestionId === question.id && 'opacity-100'
                )}
                onClick={(e) => {
                  e.stopPropagation()
                  deleteQuestion(question.id)
                }}
              >
                <IconTrashCan className="h-3.5 w-3.5" />
              </button>
            </div>
          ))}
          {thankYouBlocks.length === 0 && (
            <button
              className="w-full flex items-center gap-2 px-3 py-2 rounded-xl cursor-pointer hover:bg-default text-muted text-left"
              onClick={() => addQuestion('thank_you')}
            >
              <IconBubbleDots className="h-4 w-4" />
              <span className="text-sm">Add thank you page</span>
            </button>
          )}
        </div>
      </div>
    </aside>
  )
}
