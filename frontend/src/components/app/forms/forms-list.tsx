'use client'

import { useState } from 'react'
import Link from 'next/link'
import { useRouter } from 'next/navigation'
import { IconDotGrid1x3Vertical, IconFileText, IconFolder1, IconBulletList, IconBlocks } from '@central-icons-react/round-outlined-radius-3-stroke-1.5'
import { Button } from '@/components/ui/button'
import { Card, CardContent } from '@/components/ui/card'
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
import { apiFetch } from '@/lib/api'
import { toast, Table, Chip, Checkbox } from '@heroui/react'
import { formatDistanceToNow } from 'date-fns'
import type { Form } from '@/types/database'
import { NewFormButton } from '@/components/app/forms/new-form-button'

interface FormsListProps {
  forms: Form[]
  responseCountMap: Record<string, number>
}

export function FormsList({ forms: initialForms, responseCountMap }: FormsListProps) {
  const [forms, setForms] = useState(initialForms)
  const [deleteForm, setDeleteForm] = useState<Form | null>(null)
  const [view, setView] = useState<'list' | 'board'>('list')
  const router = useRouter()

  const handleDelete = async () => {
    if (!deleteForm) return

    try {
      const res = await apiFetch(`/api/forms/${deleteForm.id}`, { method: 'DELETE' })
      if (!res.ok) throw new Error('Failed to delete form')
      setForms(forms.filter((f) => f.id !== deleteForm.id))
      toast.success('Form deleted')
    } catch {
      toast.danger('Failed to delete form')
    }
    setDeleteForm(null)
  }

  const handleDuplicate = async (form: Form) => {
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
      const data = await res.json()
      setForms([data as Form, ...forms])
      toast.success('Form duplicated')
    } catch {
      toast.danger('Failed to duplicate form')
    }
  }

  return (
    <>
      {/* Page Header */}
      <div className="flex items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight">Forms</h1>
          <p className="text-[13px] text-muted/70 mt-1">
            {forms.length} form{forms.length !== 1 ? 's' : ''} in your workspace
          </p>
        </div>
        <div className="flex items-center gap-2">
          <div className="flex items-center gap-0.5 border border-border/40 rounded-lg p-0.5">
            <button
              onClick={() => setView('list')}
              className={`flex items-center justify-center h-7 w-7 rounded-md transition-colors ${
                view === 'list' ? 'bg-default text-foreground' : 'text-muted hover:text-foreground'
              }`}
            >
              <IconBulletList className="h-3.5 w-3.5" />
            </button>
            <button
              onClick={() => setView('board')}
              className={`flex items-center justify-center h-7 w-7 rounded-md transition-colors ${
                view === 'board' ? 'bg-default text-foreground' : 'text-muted hover:text-foreground'
              }`}
            >
              <IconBlocks className="h-3.5 w-3.5" />
            </button>
          </div>
          <NewFormButton />
        </div>
      </div>

      {/* Forms Table */}
      {forms.length === 0 ? (
        <div className="border border-border/40 rounded-2xl bg-white dark:bg-surface overflow-hidden w-full">
          <div className="flex flex-col items-center justify-center py-16">
            <div className="w-12 h-12 rounded-2xl bg-default/50 flex items-center justify-center mb-4">
              <IconFileText className="w-5 h-5 text-muted/40" />
            </div>
            <p className="font-semibold text-[15px] tracking-tight mb-1">No forms found</p>
            <p className="text-muted/60 text-[13px]">
              Create your first form to get started
            </p>
          </div>
        </div>
      ) : view === 'list' ? (
        /* List View */
        <Table>
          <Table.ScrollContainer>
            <Table.Content
              aria-label="Forms"
              selectionMode="multiple"
              onRowAction={(key) => router.push(`/forms/${key}/responses`)}
            >
              <Table.Header>
                <Table.Column className="pr-0">
                  <Checkbox aria-label="Select all" slot="selection">
                    <Checkbox.Content>
                      <Checkbox.Control>
                        <Checkbox.Indicator />
                      </Checkbox.Control>
                    </Checkbox.Content>
                  </Checkbox>
                </Table.Column>
                <Table.Column isRowHeader>Form</Table.Column>
                <Table.Column>Status</Table.Column>
                <Table.Column>Questions</Table.Column>
                <Table.Column>Responses</Table.Column>
                <Table.Column>Updated</Table.Column>
                <Table.Column> </Table.Column>
              </Table.Header>
              <Table.Body items={forms}>
                {(form) => (
                  <Table.Row id={form.id}>
                    <Table.Cell className="pr-0">
                      <Checkbox aria-label={`Select ${form.title}`} slot="selection" variant="secondary">
                        <Checkbox.Content>
                          <Checkbox.Control>
                            <Checkbox.Indicator />
                          </Checkbox.Control>
                        </Checkbox.Content>
                      </Checkbox>
                    </Table.Cell>
                    <Table.Cell>
                      <div className="flex items-center gap-2.5 min-w-0">
                        <IconFolder1 className={`w-4 h-4 shrink-0 ${
                          form.is_published ? 'text-emerald-600 dark:text-emerald-400' : 'text-muted'
                        }`} />
                        <Link
                          href={`/forms/${form.id}/edit`}
                          className="font-medium hover:underline"
                          onClick={(e) => e.stopPropagation()}
                        >
                          {form.title}
                        </Link>
                      </div>
                    </Table.Cell>
                    <Table.Cell>
                      <Chip color={form.is_published ? 'success' : 'warning'} size="sm">
                        {form.is_published ? 'Live' : 'Draft'}
                      </Chip>
                    </Table.Cell>
                    <Table.Cell>{form.questions?.length || 0}</Table.Cell>
                    <Table.Cell>{responseCountMap[form.id] || 0}</Table.Cell>
                    <Table.Cell>
                      {formatDistanceToNow(new Date(form.updated_at), { addSuffix: true })}
                    </Table.Cell>
                    <Table.Cell>
                      <div onClick={(e) => e.stopPropagation()}>
                        <DropdownMenu>
                          <DropdownMenuTrigger asChild>
                            <Button variant="ghost" size="icon" className="h-7 w-7">
                              <IconDotGrid1x3Vertical className="h-4 w-4" />
                            </Button>
                          </DropdownMenuTrigger>
                          <DropdownMenuContent align="end">
                            <DropdownMenuItem asChild>
                              <Link href={`/forms/${form.id}/edit`}>Edit form</Link>
                            </DropdownMenuItem>
                            {form.is_published && (
                              <DropdownMenuItem asChild>
                                <Link href={`/f/${form.short_id || form.id}`} target="_blank">View live</Link>
                              </DropdownMenuItem>
                            )}
                            <DropdownMenuItem asChild>
                              <Link href={`/forms/${form.id}/responses`}>View responses</Link>
                            </DropdownMenuItem>
                            <DropdownMenuSeparator />
                            <DropdownMenuItem onClick={() => handleDuplicate(form)}>Duplicate</DropdownMenuItem>
                            <DropdownMenuSeparator />
                            <DropdownMenuItem variant="destructive" onClick={() => setDeleteForm(form)}>
                              Delete
                            </DropdownMenuItem>
                          </DropdownMenuContent>
                        </DropdownMenu>
                      </div>
                    </Table.Cell>
                  </Table.Row>
                )}
              </Table.Body>
            </Table.Content>
          </Table.ScrollContainer>
        </Table>
    ) : (
        /* Board View */
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4 w-full">
          {forms.map((form) => (
            <Card
              key={form.id}
              className="group p-0 overflow-hidden cursor-pointer hover:border-foreground/20 transition-colors"
              onClick={() => router.push(`/forms/${form.id}/responses`)}
            >
              {/* Live preview */}
              <div className="relative h-40 overflow-hidden border-b border-border bg-background">
                {form.is_published ? (
                  <iframe
                    src={`/f/${form.short_id || form.id}`}
                    title={`Preview of ${form.title}`}
                    loading="lazy"
                    tabIndex={-1}
                    className="w-[200%] h-[200%] origin-top-left scale-50 pointer-events-none select-none"
                  />
                ) : (
                  <div className="flex h-full flex-col items-center justify-center gap-2 text-muted">
                    <IconFileText className="w-6 h-6" />
                    <span className="text-xs">Not published yet</span>
                  </div>
                )}
                <div className="absolute inset-0" />
                <div className="absolute top-2 right-2" onClick={(e) => e.stopPropagation()}>
                  <DropdownMenu>
                    <DropdownMenuTrigger asChild>
                      <Button
                        variant="ghost"
                        size="icon"
                        className="h-7 w-7 bg-surface/80 backdrop-blur opacity-0 group-hover:opacity-100 transition-opacity"
                      >
                        <IconDotGrid1x3Vertical className="h-4 w-4" />
                      </Button>
                    </DropdownMenuTrigger>
                    <DropdownMenuContent align="end">
                      <DropdownMenuItem asChild>
                        <Link href={`/forms/${form.id}/edit`}>Edit form</Link>
                      </DropdownMenuItem>
                      {form.is_published && (
                        <DropdownMenuItem asChild>
                          <Link href={`/f/${form.short_id || form.id}`} target="_blank">View live</Link>
                        </DropdownMenuItem>
                      )}
                      <DropdownMenuItem asChild>
                        <Link href={`/forms/${form.id}/responses`}>View responses</Link>
                      </DropdownMenuItem>
                      <DropdownMenuSeparator />
                      <DropdownMenuItem onClick={() => handleDuplicate(form)}>Duplicate</DropdownMenuItem>
                      <DropdownMenuSeparator />
                      <DropdownMenuItem variant="destructive" onClick={() => setDeleteForm(form)}>
                        Delete
                      </DropdownMenuItem>
                    </DropdownMenuContent>
                  </DropdownMenu>
                </div>
              </div>

              <CardContent className="flex flex-col gap-1.5 p-4">
                <div className="flex items-center justify-between gap-2">
                  <Link
                    href={`/forms/${form.id}/edit`}
                    className="font-medium hover:underline truncate"
                    onClick={(e) => e.stopPropagation()}
                  >
                    {form.title}
                  </Link>
                  <Chip color={form.is_published ? 'success' : 'warning'} size="sm">
                    {form.is_published ? 'Live' : 'Draft'}
                  </Chip>
                </div>
                <div className="flex items-center gap-3 text-xs text-muted">
                  <span className="tabular-nums">{form.questions?.length || 0} questions</span>
                  <span className="tabular-nums">{responseCountMap[form.id] || 0} responses</span>
                  <span className="ml-auto truncate">
                    {formatDistanceToNow(new Date(form.updated_at), { addSuffix: true })}
                  </span>
                </div>
              </CardContent>
            </Card>
          ))}
        </div>
      )}

      <AlertDialog open={!!deleteForm} onOpenChange={() => setDeleteForm(null)}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle className="text-[15px]">Delete form?</AlertDialogTitle>
            <AlertDialogDescription className="text-[13px]">
              This action cannot be undone. This will permanently delete &quot;{deleteForm?.title}&quot; and all its responses.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel className="text-[12px] h-8">Cancel</AlertDialogCancel>
            <AlertDialogAction
              onClick={handleDelete}
              className="bg-danger hover:bg-danger/90 text-[12px] h-8"
            >
              Delete
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </>
  )
}
