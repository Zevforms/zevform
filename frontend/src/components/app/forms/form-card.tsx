'use client'

import Link from 'next/link'
import { useRouter } from 'next/navigation'
import { Card, CardContent, CardFooter } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu'
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from '@/components/ui/alert-dialog'
import { IconDotGrid1x3Vertical, IconPencil, IconEyeOpen, IconTrashCan, IconClipboard, IconChart1 } from '@central-icons-react/round-outlined-radius-3-stroke-1.5'
import { useState } from 'react'
import { toast } from '@heroui/react'
import type { Form } from '@/types/database'
import { apiFetch } from '@/lib/api'

interface FormCardProps {
  form: Form
}

export function FormCard({ form }: FormCardProps) {
  const [showDeleteDialog, setShowDeleteDialog] = useState(false)
  const router = useRouter()

  const handleDelete = async () => {
    try {
      const res = await apiFetch(`/api/forms/${form.id}`, { method: 'DELETE' })
      if (!res.ok) throw new Error('Failed to delete form')
      toast.success('Form deleted')
      router.refresh()
    } catch {
      toast.danger('Failed to delete form')
    }
  }

  const handleDuplicate = async () => {
    try {
      const res = await apiFetch('/api/forms', {
        method: 'POST',
        body: JSON.stringify({
          workspace_id: form.workspace_id,
          title: `${form.title} (copy)`,
          description: form.description,
          questions: form.questions,
          settings: form.settings,
        }),
      })
      if (!res.ok) throw new Error('Failed to duplicate form')
      toast.success('Form duplicated')
      router.refresh()
    } catch {
      toast.danger('Failed to duplicate form')
    }
  }

  const formatDate = (dateString: string) => {
    return new Date(dateString).toLocaleDateString('en-US', {
      month: 'short',
      day: 'numeric',
      year: 'numeric',
    })
  }

  return (
    <>
      <Card className="group hover:shadow-xs transition-shadow">
        <CardContent className="p-6">
          <div className="flex items-start justify-between">
            <div className="flex-1 min-w-0">
              <Link href={`/forms/${form.id}/responses`}>
                <h3 className="font-semibold text-lg text-foreground truncate hover:underline transition-colors">
                  {form.title}
                </h3>
              </Link>
              <p className="text-sm text-muted mt-1 line-clamp-2">
                {form.description || 'No description'}
              </p>
            </div>
            <DropdownMenu>
              <DropdownMenuTrigger asChild>
                <Button variant="ghost" size="icon" className="h-8 w-8">
                  <IconDotGrid1x3Vertical className="h-4 w-4" />
                </Button>
              </DropdownMenuTrigger>
              <DropdownMenuContent align="end">
                <DropdownMenuItem asChild>
                  <Link href={`/forms/${form.id}/edit`}>
                    <IconPencil className="mr-2 h-4 w-4" />
                    IconPencil
                  </Link>
                </DropdownMenuItem>
                {form.is_published && (
                  <DropdownMenuItem asChild>
                    <Link href={`/f/${form.short_id || form.id}`} target="_blank">
                      <IconEyeOpen className="mr-2 h-4 w-4" />
                      View
                    </Link>
                  </DropdownMenuItem>
                )}
                <DropdownMenuItem asChild>
                  <Link href={`/forms/${form.id}/responses`}>
                    <IconChart1 className="mr-2 h-4 w-4" />
                    Responses
                  </Link>
                </DropdownMenuItem>
                <DropdownMenuItem onClick={handleDuplicate}>
                  <IconClipboard className="mr-2 h-4 w-4" />
                  Duplicate
                </DropdownMenuItem>
                <DropdownMenuSeparator />
                <DropdownMenuItem
                  className="text-danger"
                  onClick={() => setShowDeleteDialog(true)}
                >
                  <IconTrashCan className="mr-2 h-4 w-4" />
                  Delete
                </DropdownMenuItem>
              </DropdownMenuContent>
            </DropdownMenu>
          </div>

          <div className="mt-4 flex items-center gap-4 text-sm text-muted">
            <span>{form.questions?.length || 0} questions</span>
            <span>•</span>
            <span
              className={`px-2 py-0.5 rounded-full text-xs font-medium ${
                form.is_published
                  ? 'bg-foreground text-background'
                  : 'bg-default text-muted'
              }`}
            >
              {form.is_published ? 'Published' : 'Draft'}
            </span>
          </div>
        </CardContent>
        <CardFooter className="px-6 py-3 bg-default/50 border-t border-border">
          <span className="text-xs text-muted">
            Updated {formatDate(form.updated_at)}
          </span>
        </CardFooter>
      </Card>

      <AlertDialog open={showDeleteDialog} onOpenChange={setShowDeleteDialog}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Delete form?</AlertDialogTitle>
            <AlertDialogDescription>
              This action cannot be undone. This will permanently delete the form and all its
              responses.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Cancel</AlertDialogCancel>
            <AlertDialogAction
              onClick={handleDelete}
              className="bg-danger hover:bg-danger/90"
            >
              Delete
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </>
  )
}
