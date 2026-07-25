'use client'

import { useState, useMemo } from 'react'
import { useRouter } from 'next/navigation'
import { Table, Chip } from '@heroui/react'
import { Button } from '@/components/ui/button'
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog'
import { IconCalendar1, IconChevronLeft, IconChevronRight, IconCloudDownload, IconFileText, IconLock, IconCrown } from '@central-icons-react/round-outlined-radius-3-stroke-1.5'
import { cn } from '@/lib/utils'
import type { Form, Response, Question } from '@/types/database'

interface ResponsesViewProps {
  form: Form
  responses: Response[]
  completedCount: number
  partialCount: number
  isPro?: boolean
}

const ITEMS_PER_PAGE = 20

export function ResponsesView({ form, responses, completedCount, partialCount, isPro = false }: ResponsesViewProps) {
  const router = useRouter()
  const [filter, setFilter] = useState<'all' | 'completed' | 'partial'>('all')
  const [currentPage, setCurrentPage] = useState(1)
  const [viewResponse, setViewResponse] = useState<Response | null>(null)

  // For free users, only show completed responses
  const availableResponses = useMemo(() => {
    if (isPro) return responses
    // Free users only see completed responses
    return responses.filter(r => r.metadata?.isComplete !== false)
  }, [responses, isPro])

  // Filter responses
  const filteredResponses = useMemo(() => {
    if (filter === 'completed') {
      return availableResponses.filter(r => r.metadata?.isComplete !== false)
    }
    if (filter === 'partial') {
      // Only Pro users can view partial (this is gated in UI)
      return availableResponses.filter(r => r.metadata?.isComplete === false)
    }
    return availableResponses
  }, [availableResponses, filter])

  // Pagination
  const totalPages = Math.ceil(filteredResponses.length / ITEMS_PER_PAGE)
  const paginatedResponses = filteredResponses.slice(
    (currentPage - 1) * ITEMS_PER_PAGE,
    currentPage * ITEMS_PER_PAGE
  )

  // Get questions that should be shown (exclude welcome/thank_you)
  const displayQuestions = form.questions.filter(
    (q) => q.type !== 'welcome' && q.type !== 'thank_you'
  )

  // Determine columns - always use displayQuestions as the base
  const columns = useMemo(() => {
    return displayQuestions.map(q => ({
      id: q.id,
      title: q.title,
      type: q.type
    }))
  }, [displayQuestions])

  const formatAnswer = (answer: unknown): string => {
    if (answer === undefined || answer === null) return ''
    if (typeof answer === 'object' && !Array.isArray(answer)) {
      try {
        return JSON.stringify(answer)
      } catch {
        return '[Object]'
      }
    }
    if (Array.isArray(answer)) return answer.join(', ')
    return String(answer)
  }

  const formatDate = (dateString: string) => {
    return new Date(dateString).toLocaleString('en-US', {
      month: 'short',
      day: 'numeric',
      year: 'numeric',
      hour: 'numeric',
      minute: '2-digit',
      hour12: true,
    })
  }

  const handleDownloadCSV = () => {
    const headers = ['Submitted at', ...columns.map(c => c.title)]
    const rows = filteredResponses.map(r => [
      formatDate(r.submitted_at),
      ...columns.map(c => formatAnswer(r.answers?.[c.id]))
    ])
    
    const csvContent = [
      headers.join(','),
      ...rows.map(row => row.map(cell => `"${String(cell).replace(/"/g, '""')}"`).join(','))
    ].join('\n')

    const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' })
    const link = document.createElement('a')
    link.href = URL.createObjectURL(blob)
    link.download = `${form.title.replace(/[^a-z0-9]/gi, '_')}_responses.csv`
    link.click()
  }

  if (responses.length === 0) {
    return (
      <div className="flex flex-col items-center justify-center py-24">
        <div className="w-12 h-12 rounded-2xl bg-default/50 flex items-center justify-center mb-4">
          <IconFileText className="w-5 h-5 text-muted/40" />
        </div>
        <p className="font-semibold text-[15px] tracking-tight mb-1">
          No responses yet
        </p>
        <p className="text-muted/60 text-[13px] text-center max-w-sm">
          Share your form to start collecting responses from your audience.
        </p>
      </div>
    )
  }

  return (
    <div className="space-y-4">
      {/* Filter tabs and actions */}
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-0.5">
          <button
            onClick={() => { setFilter('all'); setCurrentPage(1) }}
            className={cn(
              "px-2.5 py-1 text-[13px] font-medium rounded-lg transition-colors",
              filter === 'all' 
                ? "bg-default text-foreground" 
                : "text-muted hover:text-foreground hover:bg-default/50"
            )}
          >
            All <span className="ml-1 text-muted/60">{availableResponses.length}</span>
          </button>
          <button
            onClick={() => { setFilter('completed'); setCurrentPage(1) }}
            className={cn(
              "px-2.5 py-1 text-[13px] font-medium rounded-lg transition-colors",
              filter === 'completed' 
                ? "bg-default text-foreground" 
                : "text-muted hover:text-foreground hover:bg-default/50"
            )}
          >
            Completed <span className="ml-1 text-muted/60">{completedCount}</span>
          </button>
          {isPro ? (
            <button
              onClick={() => { setFilter('partial'); setCurrentPage(1) }}
              className={cn(
                "px-2.5 py-1 text-[13px] font-medium rounded-lg transition-colors",
                filter === 'partial' 
                  ? "bg-default text-foreground" 
                  : "text-muted hover:text-foreground hover:bg-default/50"
              )}
            >
              Partial <span className="ml-1 text-muted/60">{partialCount}</span>
            </button>
          ) : partialCount > 0 ? (
            <button
              onClick={() => router.push('/billing')}
              className="px-2.5 py-1 text-[13px] font-medium rounded-lg transition-colors text-muted hover:text-foreground hover:bg-default/50 flex items-center gap-1.5"
            >
              <IconLock className="h-3 w-3" />
              Partial <span className="ml-1 text-muted/60">{partialCount}</span>
              <span className="text-[10px] px-1.5 py-0.5 rounded bg-pink-100 text-pink-600 font-medium">PRO</span>
            </button>
          ) : null}
        </div>

        <Button 
          variant="ghost" 
          size="sm" 
          onClick={handleDownloadCSV}
          className="h-8 text-[13px] text-muted hover:text-foreground rounded-lg"
        >
          <IconCloudDownload className="h-3.5 w-3.5 mr-1.5" />
          Download CSV
        </Button>
      </div>

      {/* Table */}
      <Table>
        <Table.ScrollContainer>
          <Table.Content
            aria-label="Form responses"
            onRowAction={(key) => {
              const r = paginatedResponses.find((x) => x.id === key)
              if (r) setViewResponse(r)
            }}
          >
            <Table.Header>
              <Table.Column>#</Table.Column>
              <Table.Column isRowHeader>Answers</Table.Column>
              <Table.Column>
                <div className="flex items-center gap-1.5">
                  <IconCalendar1 className="h-3 w-3" />
                  Date
                </div>
              </Table.Column>
              <Table.Column>Time</Table.Column>
            </Table.Header>
            <Table.Body>
              {paginatedResponses.map((response, rIdx) => {
                const number = (currentPage - 1) * ITEMS_PER_PAGE + rIdx + 1
                const submitted = new Date(response.submitted_at)
                const date = submitted.toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' })
                const time = submitted.toLocaleTimeString('en-US', { hour: 'numeric', minute: '2-digit', hour12: true })
                const preview = columns
                  .map((col) => formatAnswer(response.answers?.[col.id]))
                  .filter(Boolean)
                  .join(' · ')
                return (
                  <Table.Row key={response.id} id={response.id}>
                    <Table.Cell>{number}</Table.Cell>
                    <Table.Cell>
                      <span className="block truncate max-w-xl">
                        {preview || <span className="text-muted/40">No answers</span>}
                      </span>
                    </Table.Cell>
                    <Table.Cell>{date}</Table.Cell>
                    <Table.Cell>{time}</Table.Cell>
                  </Table.Row>
                )
              })}
            </Table.Body>
          </Table.Content>
        </Table.ScrollContainer>
      </Table>

      {/* Response detail */}
      <Dialog open={!!viewResponse} onOpenChange={(open) => { if (!open) setViewResponse(null) }}>
        <DialogContent className="max-w-xl">
          <DialogHeader>
            <div className="flex items-center gap-2">
              <DialogTitle>Response details</DialogTitle>
              {viewResponse && (
                <Chip
                  color={viewResponse.metadata?.isComplete !== false ? 'success' : 'warning'}
                  size="sm"
                >
                  {viewResponse.metadata?.isComplete !== false ? 'Completed' : 'Partial'}
                </Chip>
              )}
            </div>
            <DialogDescription>
              {viewResponse && (
                <span className="flex items-center gap-1.5">
                  <IconCalendar1 className="h-3.5 w-3.5" />
                  {new Date(viewResponse.submitted_at).toLocaleString('en-US', {
                    weekday: 'short', month: 'short', day: 'numeric', year: 'numeric',
                    hour: 'numeric', minute: '2-digit', hour12: true,
                  })}
                </span>
              )}
            </DialogDescription>
          </DialogHeader>
          <div className="flex flex-col gap-3 max-h-[60vh] overflow-y-auto -mx-1 px-1 py-1">
            {viewResponse && columns.map((col, idx) => {
              const answer = formatAnswer(viewResponse.answers?.[col.id])
              return (
                <div key={col.id} className="rounded-xl border border-border bg-surface-secondary/40 px-4 py-3">
                  <div className="flex items-start gap-2 mb-1.5">
                    <span className="flex h-5 w-5 shrink-0 items-center justify-center rounded-md bg-default text-[10px] font-semibold tabular-nums">
                      {idx + 1}
                    </span>
                    <span className="text-xs font-medium text-muted leading-5">{col.title}</span>
                  </div>
                  {answer ? (
                    <p className="text-sm pl-7 whitespace-pre-wrap break-words">{answer}</p>
                  ) : (
                    <p className="text-sm pl-7 italic text-muted/50">Not answered</p>
                  )}
                </div>
              )
            })}
          </div>
        </DialogContent>
      </Dialog>

      {/* Pagination */}
      {totalPages > 1 && (
        <div className="flex items-center justify-center gap-0.5 pt-1">
          <Button
            variant="ghost"
            size="icon"
            className="h-7 w-7 rounded-lg"
            onClick={() => setCurrentPage(p => Math.max(1, p - 1))}
            disabled={currentPage === 1}
          >
            <IconChevronLeft className="h-3.5 w-3.5" />
          </Button>
          
          {Array.from({ length: Math.min(5, totalPages) }, (_, i) => {
            let pageNum: number
            if (totalPages <= 5) {
              pageNum = i + 1
            } else if (currentPage <= 3) {
              pageNum = i + 1
            } else if (currentPage >= totalPages - 2) {
              pageNum = totalPages - 4 + i
            } else {
              pageNum = currentPage - 2 + i
            }
            
            return (
              <Button
                key={pageNum}
                variant={currentPage === pageNum ? "default" : "ghost"}
                size="icon"
                className="h-7 w-7 text-[13px] rounded-lg"
                onClick={() => setCurrentPage(pageNum)}
              >
                {pageNum}
              </Button>
            )
          })}

          <Button
            variant="ghost"
            size="icon"
            className="h-7 w-7 rounded-lg"
            onClick={() => setCurrentPage(p => Math.min(totalPages, p + 1))}
            disabled={currentPage === totalPages}
          >
            <IconChevronRight className="h-3.5 w-3.5" />
          </Button>
        </div>
      )}
    </div>
  )
}
