'use client'

import Link from 'next/link'
import { useFormBuilder } from '@/store/form-builder'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Tooltip, TooltipContent, TooltipTrigger } from '@/components/ui/tooltip'
import { Chip } from '@heroui/react'
import { IconChevronLeft, IconPlay, IconLoader, IconColorPicker, IconColorSwatch, IconBranch, IconPlugin1, IconSettingsGear1, IconShareAndroid, IconChart1 } from '@central-icons-react/round-outlined-radius-3-stroke-1.5'
import { cn } from '@/lib/utils'
import { useState } from 'react'

interface FormBuilderHeaderProps {
  onSave: () => Promise<void>
  onPublish: () => Promise<void>
  isPublished: boolean
  isDirty: boolean
  showThemeEditor: boolean
  onToggleThemeEditor: () => void
  showLogicPanel: boolean
  onToggleLogicPanel: () => void
  showSettingsPanel: boolean
  onToggleSettingsPanel: () => void
  showSharePanel: boolean
  onToggleSharePanel: () => void
  onCloseAllPanels: () => void
}

export function FormBuilderHeader({
  onSave,
  onPublish,
  isPublished,
  isDirty,
  showThemeEditor,
  onToggleThemeEditor,
  showLogicPanel,
  onToggleLogicPanel,
  showSettingsPanel,
  onToggleSettingsPanel,
  showSharePanel,
  onToggleSharePanel,
  onCloseAllPanels,
}: FormBuilderHeaderProps) {
  const { form, setTitle } = useFormBuilder()
  const [isSaving, setIsSaving] = useState(false)
  const [isPublishing, setIsPublishing] = useState(false)

  const isInBuildMode = !showThemeEditor && !showSettingsPanel && !showSharePanel && !showLogicPanel

  const handleSave = async () => {
    setIsSaving(true)
    await onSave()
    setIsSaving(false)
  }

  const handlePublish = async () => {
    setIsPublishing(true)
    await onPublish()
    setIsPublishing(false)
  }

  const tabs: {
    id: string
    label: string
    icon: React.ReactNode
    active?: boolean
    onClick?: () => void
    href?: string
  }[] = [
    { id: 'build', label: 'Build', icon: <IconColorPicker className="h-3.5 w-3.5" />, active: isInBuildMode, onClick: onCloseAllPanels },
    { id: 'design', label: 'Design', icon: <IconColorSwatch className="h-3.5 w-3.5" />, active: showThemeEditor, onClick: onToggleThemeEditor },
    { id: 'logic', label: 'Logic', icon: <IconBranch className="h-3.5 w-3.5" />, active: showLogicPanel, onClick: onToggleLogicPanel },
    { id: 'integrations', label: 'Integrations', icon: <IconPlugin1 className="h-3.5 w-3.5" />, href: `/forms/${form?.id}/integrations` },
    { id: 'settings', label: 'Settings', icon: <IconSettingsGear1 className="h-3.5 w-3.5" />, active: showSettingsPanel, onClick: onToggleSettingsPanel },
    { id: 'share', label: 'Share', icon: <IconShareAndroid className="h-3.5 w-3.5" />, active: showSharePanel, onClick: onToggleSharePanel },
    { id: 'results', label: 'Results', icon: <IconChart1 className="h-3.5 w-3.5" />, href: `/forms/${form?.id}/responses` },
  ]

  const tabClass = (active?: boolean) =>
    cn(
      'flex items-center gap-1.5 h-7 px-3 rounded-lg text-[13px] font-medium transition-colors',
      active
        ? 'bg-white dark:bg-background text-foreground shadow-none border border-border/60'
        : 'text-muted hover:text-foreground'
    )

  return (
    <header className="bg-white dark:bg-surface border-b border-border/40">
      <div className="h-12 flex items-center justify-between px-3 gap-3">
        {/* Left: back + title + status */}
        <div className="flex items-center gap-1.5 min-w-0 flex-1">
          <Tooltip>
            <TooltipTrigger asChild>
              <Link href="/forms">
                <Button variant="ghost" size="icon" className="h-8 w-8 shrink-0">
                  <IconChevronLeft className="h-4 w-4" />
                </Button>
              </Link>
            </TooltipTrigger>
            <TooltipContent side="bottom">Back to forms</TooltipContent>
          </Tooltip>
          <Input
            value={form.title}
            onChange={(e) => setTitle(e.target.value)}
            className="text-[14px] font-medium border border-border/60 shadow-none bg-transparent hover:bg-default/50 focus-visible:bg-default/50 w-44 h-8 px-2 rounded-lg"
            placeholder="Untitled Form"
          />
        </div>

        {/* Center: segmented tabs */}
        <nav className="flex items-center gap-0.5 bg-default/60 rounded-xl p-1 shrink-0">
          {tabs.map((tab) =>
            tab.href ? (
              <Link key={tab.id} href={tab.href} className={tabClass(false)}>
                {tab.icon}
                {tab.label}
              </Link>
            ) : (
              <button key={tab.id} onClick={tab.onClick} className={tabClass(tab.active)}>
                {tab.icon}
                {tab.label}
              </button>
            )
          )}
        </nav>

        {/* Right: actions */}
        <div className="flex items-center gap-2 flex-1 justify-end">
          <Chip size="sm" color={isPublished ? 'success' : 'warning'} className="shrink-0">
            {isPublished ? 'Live' : 'Draft'}
          </Chip>
          {isDirty && (
            <Chip size="sm" className="shrink-0">Unsaved</Chip>
          )}
          {form.id && (
            <Tooltip>
              <TooltipTrigger asChild>
                <Button
                  variant="ghost"
                  size="icon"
                  className="h-8 w-8"
                  onClick={async () => {
                    // Save pending changes first so the preview matches the editor
                    if (isDirty) await handleSave()
                    window.open(`/forms/${form.id}/preview`, '_blank')
                  }}
                >
                  <IconPlay className="h-4 w-4" />
                </Button>
              </TooltipTrigger>
              <TooltipContent side="bottom">Preview form</TooltipContent>
            </Tooltip>
          )}

          <Button
            variant="outline"
            size="sm"
            onClick={handleSave}
            disabled={!isDirty || isSaving}
            className="text-[13px] h-8 rounded-xl border-border"
          >
            {isSaving ? 'Saving...' : 'Save'}
          </Button>

          <Button
            variant={isPublished ? 'outline' : 'default'}
            size="sm"
            onClick={handlePublish}
            disabled={isPublishing}
            className={cn(
              'text-[13px] h-8 rounded-xl gap-2',
              !isPublished && 'bg-foreground text-background hover:bg-foreground/90'
            )}
          >
            {isPublishing && <IconLoader className="h-4 w-4 animate-spin" />}
            {isPublished ? 'Unpublish' : 'Publish'}
          </Button>
        </div>
      </div>
    </header>
  )
}
