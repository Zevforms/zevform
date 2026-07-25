'use client'

import { useEffect, useCallback, useState } from 'react'
import { useRouter } from 'next/navigation'
import { useFormBuilder } from '@/store/form-builder'
import { apiFetch } from '@/lib/api'
import { FormBuilderHeader } from './builder-header'
import { BlockList } from './block-list'
import { FormPreview } from './form-preview'
import { BlockEditor } from './block-editor'
import { ThemeEditor } from './theme-editor'
import { SettingsPanel } from './settings-panel'
import { SharePanel } from './share-panel'
import { LogicFlowPanel } from './logic-flow-panel'
import { toast } from '@heroui/react'
import type { Form } from '@/types/database'

interface FormBuilderProps {
  form: Form
}

export function FormBuilder({ form }: FormBuilderProps) {
  const router = useRouter()
  const { setForm, form: currentForm, isDirty, setDirty } = useFormBuilder()
  const [showThemeEditor, setShowThemeEditor] = useState(false)
  const [showLogicPanel, setShowLogicPanel] = useState(false)
  const [showSettingsPanel, setShowSettingsPanel] = useState(false)
  const [showSharePanel, setShowSharePanel] = useState(false)
  const [isPublished, setIsPublished] = useState(form.is_published)

  useEffect(() => {
    setForm({
      id: form.id,
      title: form.title,
      description: form.description || '',
      questions: form.questions || [],
      settings: form.settings,
      is_published: form.is_published,
      short_id: form.short_id,
      workspace_id: form.workspace_id,
    })
    setIsPublished(form.is_published)
  }, [form, setForm])

  const handleSave = useCallback(async () => {
    try {
      const res = await apiFetch(`/api/forms/${form.id}`, {
        method: 'PATCH',
        body: JSON.stringify({
          title: currentForm.title,
          description: currentForm.description,
          questions: currentForm.questions,
          settings: currentForm.settings,
        }),
      })
      if (!res.ok) throw new Error('Failed to save form')
      toast.success('Form saved')
      setDirty(false)
    } catch {
      toast.danger('Failed to save form')
    }
  }, [currentForm, form.id, setDirty])

  const handlePublish = async () => {
    const newPublishedState = !isPublished
    try {
      const res = await apiFetch(`/api/forms/${form.id}`, {
        method: 'PATCH',
        body: JSON.stringify({
          is_published: newPublishedState,
        }),
      })
      if (!res.ok) throw new Error('Failed to update form')
      setIsPublished(newPublishedState)
      toast.success(newPublishedState ? 'Form published!' : 'Form unpublished')
    } catch {
      toast.danger('Failed to update form')
    }
  }

  // Auto-save on Cmd/Ctrl + S
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key === 's') {
        e.preventDefault()
        if (isDirty) handleSave()
      }
    }

    window.addEventListener('keydown', handleKeyDown)
    return () => window.removeEventListener('keydown', handleKeyDown)
  }, [isDirty, handleSave])

  const handleCloseAllPanels = useCallback(() => {
    setShowThemeEditor(false)
    setShowSettingsPanel(false)
    setShowSharePanel(false)
  }, [])

  return (
    <div className="h-screen flex flex-col bg-[#fafafa] dark:bg-background">
      <FormBuilderHeader
        onSave={handleSave}
        onPublish={handlePublish}
        isPublished={isPublished}
        isDirty={isDirty}
        showThemeEditor={showThemeEditor}
        onToggleThemeEditor={() => setShowThemeEditor(!showThemeEditor)}
        showLogicPanel={showLogicPanel}
        onToggleLogicPanel={() => setShowLogicPanel(!showLogicPanel)}
        showSettingsPanel={showSettingsPanel}
        onToggleSettingsPanel={() => setShowSettingsPanel(!showSettingsPanel)}
        showSharePanel={showSharePanel}
        onToggleSharePanel={() => setShowSharePanel(!showSharePanel)}
        onCloseAllPanels={handleCloseAllPanels}
      />
      <div className="flex-1 flex overflow-hidden">
        {/* Left sidebar - Block list */}
        <BlockList />
        
        {/* Center - Form preview */}
        <FormPreview />
        
        {/* Right sidebar - Block editor or Theme editor */}
        {showThemeEditor ? (
          <ThemeEditor />
        ) : (
          <BlockEditor />
        )}
      </div>
      
      {/* Settings Panel */}
      <SettingsPanel
        open={showSettingsPanel}
        onClose={() => setShowSettingsPanel(false)}
      />
      
      {/* Share Panel */}
      <SharePanel
        open={showSharePanel}
        onClose={() => setShowSharePanel(false)}
      />
      
      {/* Logic Flow Panel */}
      <LogicFlowPanel
        open={showLogicPanel}
        onClose={() => setShowLogicPanel(false)}
      />
    </div>
  )
}
