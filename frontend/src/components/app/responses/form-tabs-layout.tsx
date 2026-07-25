'use client'

import Link from 'next/link'
import { usePathname } from 'next/navigation'
import { Button } from '@/components/ui/button'
import { IconChainLink1 as LinkIcon, IconPencil, IconChevronLeft } from '@central-icons-react/round-outlined-radius-3-stroke-1.5'
import { cn } from '@/lib/utils'
import { toast } from '@heroui/react'
import type { Form } from '@/types/database'

interface FormTabsLayoutProps {
  form: Form
  children: React.ReactNode
}

const tabs = [
  { id: 'responses', label: 'Submissions', path: '/responses' },
  { id: 'share', label: 'Share', path: '/share' },
  { id: 'integrations', label: 'Integrations', path: '/integrations' },
  { id: 'insights', label: 'Insights', path: '/insights' },
  { id: 'settings', label: 'Settings', path: '/settings' },
]

export function FormTabsLayout({ form, children }: FormTabsLayoutProps) {
  const pathname = usePathname()
  const baseUrl = `/forms/${form.id}`

  const copyLink = async () => {
    const formUrl = `${window.location.origin}/f/${form.short_id || form.id}`
    await navigator.clipboard.writeText(formUrl)
    toast.success('Form link copied to clipboard')
  }

  return (
    <div className="min-h-screen -mt-9">
      {/* Header */}
      <div className="border-b border-border/40">
        <div className="px-6">
          {/* Top row */}
          <div className="flex items-center justify-between h-14">
            <div className="flex items-center gap-2.5 min-w-0">
              <Link 
                href="/forms" 
                className="shrink-0 text-muted hover:text-foreground transition-colors"
              >
                <IconChevronLeft className="h-4 w-4" />
              </Link>
              <h1 className="text-[15px] font-semibold truncate">
                {form.title}
              </h1>
            </div>
            <div className="flex items-center gap-1.5">
              <Button 
                variant="ghost" 
                size="sm" 
                className="h-8 px-2.5 text-muted hover:text-foreground"
                onClick={copyLink}
                title="Copy form link"
              >
                <LinkIcon className="h-3.5 w-3.5" />
              </Button>
              <Link href={`${baseUrl}/edit`}>
                <Button 
                  size="sm" 
                  className="h-8 text-[12px] gap-1.5 rounded-lg px-3"
                >
                  <IconPencil className="h-3.5 w-3.5" />
                  Edit
                </Button>
              </Link>
            </div>
          </div>

          {/* Tabs */}
          <div className="flex items-center gap-0.5 -mb-px overflow-x-auto scrollbar-none">
            {tabs.map((tab) => {
              const href = `${baseUrl}${tab.path}`
              const isActive = pathname === href || 
                (tab.id === 'responses' && pathname === baseUrl)
              
              return (
                <Link
                  key={tab.id}
                  href={href}
                  className={cn(
                    "text-[13px] font-medium px-3 pb-2.5 border-b-2 transition-colors whitespace-nowrap",
                    isActive 
                      ? "text-foreground border-foreground" 
                      : "text-muted/70 hover:text-foreground border-transparent"
                  )}
                >
                  {tab.label}
                </Link>
              )
            })}
          </div>
        </div>
      </div>

      {/* Content */}
      <div className="p-6">
        {children}
      </div>
    </div>
  )
}
