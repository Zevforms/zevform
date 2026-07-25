'use client'

import { useRef, useState } from 'react'
import { useRouter } from 'next/navigation'
import { uploads, apiFetch } from '@/lib/api'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { IconPencil } from '@central-icons-react/round-outlined-radius-3-stroke-1.5'
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog'
import { toast } from '@heroui/react'

interface WorkspaceSettingsProps {
  userId: string
  workspace: {
    id: string
    name: string
    slug: string
    icon: string
  } | null
}

export function WorkspaceSettings({ userId, workspace: initialWorkspace }: WorkspaceSettingsProps) {
  const router = useRouter()
  const fileInputRef = useRef<HTMLInputElement>(null)
  const [workspace, setWorkspace] = useState(initialWorkspace)
  const [workspaceName, setWorkspaceName] = useState(initialWorkspace?.name || 'My Workspace')
  const [workspaceSlug, setWorkspaceSlug] = useState(initialWorkspace?.slug || '')
  const [iconUrl, setIconUrl] = useState(initialWorkspace?.icon || '')
  const [saving, setSaving] = useState(false)
  const [uploading, setUploading] = useState(false)
  const [deleting, setDeleting] = useState(false)
  const [deleteWorkspaceOpen, setDeleteWorkspaceOpen] = useState(false)

  const handleSave = async () => {
    setSaving(true)
    try {
      if (!workspace) {
        const response = await apiFetch('/api/workspaces', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            name: workspaceName || 'My Workspace',
            slug: workspaceSlug || userId.slice(0, 8),
            icon: '',
          }),
        })
        if (response.ok) {
          const data = await response.json()
          setWorkspace(data.workspace)
          toast.success('Workspace created!')
          router.refresh()
        } else {
          const data = await response.json()
          toast.danger(data.error || 'Failed to create workspace')
        }
      } else {
        const response = await apiFetch(`/api/workspaces/${workspace.id}`, {
          method: 'PATCH',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ name: workspaceName, slug: workspaceSlug, icon: iconUrl }),
        })
        if (response.ok) {
          toast.success('Workspace settings saved')
          router.refresh()
        } else {
          const data = await response.json()
          toast.danger(data.error || 'Failed to save')
        }
      }
    } catch {
      toast.danger('Failed to save workspace settings')
    } finally {
      setSaving(false)
    }
  }

  const handleIconUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0]
    if (!file || !workspace) return

    if (file.size > 10 * 1024 * 1024) {
      toast.danger('File too large. Max 10MB.')
      return
    }

    setUploading(true)
    try {
      const data = await uploads.upload(file, `workspaces/${workspace.id}`, workspace.id)
      setIconUrl(data.url)
      // Persist icon to backend
      await apiFetch(`/api/workspaces/${workspace.id}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ icon: data.url }),
      })
      toast.success('Workspace icon updated')
      router.refresh()
    } catch {
      toast.danger('Failed to upload icon')
    } finally {
      setUploading(false)
      if (fileInputRef.current) fileInputRef.current.value = ''
    }
  }

  const handleDeleteWorkspace = async () => {
    if (!workspace) return
    setDeleting(true)
    try {
      const response = await apiFetch(`/api/workspaces/${workspace.id}`, { method: 'DELETE' })
      if (response.ok) {
        toast.success('Workspace deleted')
        setDeleteWorkspaceOpen(false)
        router.push('/home')
        router.refresh()
      } else {
        const data = await response.json()
        toast.danger(data.error || 'Failed to delete workspace')
      }
    } catch {
      toast.danger('Failed to delete workspace')
    } finally {
      setDeleting(false)
    }
  }

  const isImageUrl = iconUrl.startsWith('http')

  return (
    <div className="px-6 pb-16 max-w-175 mx-auto">
      <h1 className="text-2xl font-semibold tracking-tight">Workspace</h1>

      {/* Workspace info card */}
      <div className="mt-8 rounded-2xl border border-border/60 bg-white dark:bg-default/30 divide-y divide-border/50">
        {/* Logo */}
        {workspace && (
          <div className="flex items-center justify-between px-5 py-4">
            <div>
              <span className="text-[13px] font-medium">Logo</span>
              <p className="text-[11px] text-muted/60 mt-0.5">Recommended size is 256x256px</p>
            </div>
            <button
              type="button"
              onClick={() => fileInputRef.current?.click()}
              className="group relative size-9 rounded-md overflow-hidden bg-default border border-border/50 flex items-center justify-center text-base hover:opacity-80 transition-opacity shrink-0"
              disabled={uploading}
            >
              {isImageUrl ? (
                <img src={iconUrl} alt="Workspace icon" className="size-full object-cover" />
              ) : (
                <span className="text-sm">{iconUrl || '📁'}</span>
              )}
              <div className="absolute inset-0 flex items-center justify-center bg-black/40 opacity-0 group-hover:opacity-100 transition-opacity rounded-md">
                <IconPencil className="size-3.5 text-white" />
              </div>
            </button>
            <input
              ref={fileInputRef}
              type="file"
              accept="image/jpeg,image/png,image/gif,image/webp,image/svg+xml"
              className="hidden"
              onChange={handleIconUpload}
            />
          </div>
        )}

        {/* Name */}
        <div className="flex items-center justify-between px-5 py-4">
          <span className="text-[13px] font-medium">Name</span>
          <Input
            value={workspaceName}
            onChange={(e) => setWorkspaceName(e.target.value)}
            onBlur={handleSave}
            className="h-8 w-44 text-[13px] text-right border-border/50"
          />
        </div>

        {/* URL */}
        <div className="flex items-center justify-between px-5 py-4">
          <span className="text-[13px] font-medium">URL</span>
          <div className="flex items-center">
            <span className="text-[13px] text-muted/60 mr-0.5">zevform.app/</span>
            <Input
              value={workspaceSlug}
              onChange={(e) => setWorkspaceSlug(e.target.value)}
              onBlur={handleSave}
              className="h-8 w-28 text-[13px] font-medium border-border/50"
            />
          </div>
        </div>
      </div>

      {/* Danger zone */}
      {workspace && (
        <>
          <h2 className="text-sm font-semibold mt-10 mb-3">Danger zone</h2>
          <div className="rounded-2xl border border-border/60 bg-white dark:bg-default/30">
            <div className="flex items-center justify-between px-5 py-4">
              <div>
                <span className="text-[13px] font-medium">Delete workspace</span>
                <p className="text-[11px] text-muted/60 mt-0.5">Schedule workspace to be permanently deleted</p>
              </div>
              <button
                onClick={() => setDeleteWorkspaceOpen(true)}
                className="text-[13px] text-danger hover:text-danger/80 font-medium transition-colors"
              >
                Delete workspace
              </button>
            </div>
          </div>
        </>
      )}

      {/* Delete workspace modal */}
      <Dialog open={deleteWorkspaceOpen} onOpenChange={setDeleteWorkspaceOpen}>
        <DialogContent className="sm:max-w-md p-5">
          <DialogHeader>
            <DialogTitle>Delete workspace</DialogTitle>
            <DialogDescription className="pt-1">
              This action cannot be undone. This will permanently delete your workspace and remove all associated forms and responses.
            </DialogDescription>
          </DialogHeader>
          <DialogFooter className="pt-2">
            <Button variant="outline" size="sm" onClick={() => setDeleteWorkspaceOpen(false)}>
              Cancel
            </Button>
            <Button
              variant="destructive"
              size="sm"
              disabled={deleting}
              onClick={handleDeleteWorkspace}
            >
              {deleting ? 'Deleting...' : 'Delete workspace'}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  )
}
