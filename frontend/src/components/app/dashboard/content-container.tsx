'use client'

import { usePathname } from 'next/navigation'
import { cn } from '@/lib/utils'

// Form detail pages (/forms/[id]/...) render their own header and go full width;
// all other dashboard pages get the centered container.
export function ContentContainer({ children }: { children: React.ReactNode }) {
  const pathname = usePathname()
  const isFullWidth = /^\/forms\/[^/]+(\/|$)/.test(pathname)

  return (
    <div className={cn('w-full min-h-full', !isFullWidth && 'mx-auto max-w-275 px-6')}>
      {children}
    </div>
  )
}
