"use client"

import * as React from "react"
import { Tooltip as HTooltip } from "@heroui/react"

import { cn } from "@/lib/utils"

function TooltipProvider({ children }: { children: React.ReactNode; delayDuration?: number }) {
  return <>{children}</>
}

function Tooltip({
  children,
  open,
  onOpenChange,
  delayDuration,
  ...props
}: React.ComponentProps<typeof HTooltip> & {
  open?: boolean
  onOpenChange?: (open: boolean) => void
  delayDuration?: number
}) {
  return (
    <HTooltip
      delay={delayDuration ?? 300}
      isOpen={open}
      onOpenChange={onOpenChange}
      {...props}
    >
      {children}
    </HTooltip>
  )
}

function TooltipTrigger({
  asChild: _asChild,
  children,
}: {
  asChild?: boolean
  children: React.ReactNode
}) {
  return <>{children}</>
}

function TooltipContent({
  className,
  sideOffset: _sideOffset,
  side: _side,
  align: _align,
  hidden,
  children,
  ...props
}: React.ComponentProps<typeof HTooltip.Content> & {
  sideOffset?: number
  side?: string
  align?: string
  hidden?: boolean
}) {
  if (hidden) return null
  return (
    <HTooltip.Content className={cn(className)} {...props}>
      {children}
    </HTooltip.Content>
  )
}

export { Tooltip, TooltipTrigger, TooltipContent, TooltipProvider }
