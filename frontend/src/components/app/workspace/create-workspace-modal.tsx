'use client'

import { useRef, useState } from 'react'
import { useRouter } from 'next/navigation'
import { uploads, apiFetch } from '@/lib/api'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog'
import { IconLoader, IconPencil, IconBuildings } from '@central-icons-react/round-outlined-radius-3-stroke-1.5'
import { toast } from '@heroui/react'
import { useWorkspace } from '@/store/workspace'

interface CreateWorkspaceModalProps {
  open: boolean
  onOpenChange: (open: boolean) => void
}

export function CreateWorkspaceModal({ open, onOpenChange }: CreateWorkspaceModalProps) {
  const router = useRouter()
  const { addWorkspace } = useWorkspace()
  const fileInputRef = useRef<HTMLInputElement>(null)
  const [name, setName] = useState('')
  const [iconUrl, setIconUrl] = useState('')
  const [isLoading, setIsLoading] = useState(false)
  const [uploading, setUploading] = useState(false)

  const handleIconUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0]
    if (!file) return

    if (file.size > 10 * 1024 * 1024) {
      toast.danger('File too large. Max 10MB.')
      return
    }

    // Preview immediately
    const reader = new FileReader()
    reader.onload = (ev) => {
      setIconUrl(ev.target?.result as string)
    }
    reader.readAsDataURL(file)
  }

  const uploadIcon = async (workspaceId: string) => {
    const file = fileInputRef.current?.files?.[0]
    if (!file) return null

    try {
      const data = await uploads.upload(file, `workspaces/${workspaceId}`, workspaceId)
      return data.url
    } catch {
      return null
    }
  }

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()

    if (!name.trim()) {
      toast.danger('Please enter a workspace name')
      return
    }

    setIsLoading(true)

    try {
      const response = await apiFetch('/api/workspaces', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ name: name.trim(), icon: '' }),
      })

      const data = await response.json()

      if (!response.ok) {
        throw new Error(data.error || 'Failed to create workspace')
      }

      // Upload icon if selected
      if (fileInputRef.current?.files?.[0]) {
        const uploadedUrl = await uploadIcon(data.workspace.id)
        if (uploadedUrl) {
          data.workspace.icon = uploadedUrl
          // Persist icon to backend
          await apiFetch(`/api/workspaces/${data.workspace.id}`, {
            method: 'PATCH',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ icon: uploadedUrl }),
          })
        }
      }

      addWorkspace(data.workspace)
      toast.success(`Workspace "${name}" created!`)
      setName('')
      setIconUrl('')
      if (fileInputRef.current) fileInputRef.current.value = ''
      onOpenChange(false)
      router.refresh()

    } catch (error) {
      console.error('Error creating workspace:', error)
      toast.danger(error instanceof Error ? error.message : 'Failed to create workspace')
    } finally {
      setIsLoading(false)
    }
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle className="text-[17px]">Create workspace</DialogTitle>
          <DialogDescription className="text-[13px]">
            Create a new workspace to organize your forms and team
          </DialogDescription>
        </DialogHeader>

        <form onSubmit={handleSubmit} className="space-y-5 mt-2">
          {/* Icon upload */}
          <div className="flex flex-col items-center gap-2">
            <button
              type="button"
              onClick={() => fileInputRef.current?.click()}
              className="group relative size-16 rounded-2xl overflow-hidden bg-default border border-border/50 flex items-center justify-center transition-opacity hover:opacity-80"
              disabled={uploading || isLoading}
            >
              {iconUrl ? (
                <img src={iconUrl} alt="Icon" className="size-full object-cover" />
              ) : (
                <IconBuildings className="size-6 text-muted/50" />
              )}
              <div className="absolute inset-0 flex items-center justify-center bg-black/40 opacity-0 group-hover:opacity-100 transition-opacity">
                <IconPencil className="size-4 text-white" />
              </div>
            </button>
            <span className="text-[11px] text-muted/60">Upload icon</span>
            <input
              ref={fileInputRef}
              type="file"
              accept="image/jpeg,image/png,image/gif,image/webp,image/svg+xml"
              className="hidden"
              onChange={handleIconUpload}
            />
          </div>

          {/* Workspace name */}
          <div className="space-y-2">
            <Label htmlFor="name" className="text-[13px]">Workspace name</Label>
            <Input
              id="name"
              placeholder="My Workspace"
              value={name}
              onChange={(e) => setName(e.target.value)}
              className="h-10 text-[13px]"
              disabled={isLoading}
            />
          </div>

          <div className="flex justify-end gap-2 pt-2">
            <Button
              type="button"
              variant="outline"
              onClick={() => onOpenChange(false)}
              disabled={isLoading}
              className="text-[12px] h-9"
            >
              Cancel
            </Button>
            <Button
              type="submit"
              disabled={isLoading || !name.trim()}
              className="text-[12px] h-9"
            >
              {isLoading ? (
                <>
                  <IconLoader className="h-3.5 w-3.5 mr-1.5 animate-spin" />
                  Creating...
                </>
              ) : (
                'Create Workspace'
              )}
            </Button>
          </div>
        </form>
      </DialogContent>
    </Dialog>
  )
}
