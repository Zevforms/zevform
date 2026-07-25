"use client"

import * as React from "react"
import { Popover as HPopover } from "@heroui/react"

import { cn } from "@/lib/utils"

function Popover({
  open,
  defaultOpen,
  onOpenChange,
  children,
}: {
  open?: boolean
  defaultOpen?: boolean
  onOpenChange?: (open: boolean) => void
  children: React.ReactNode
}) {
  return (
    <HPopover isOpen={open} defaultOpen={defaultOpen} onOpenChange={onOpenChange}>
      {children}
    </HPopover>
  )
}

function PopoverTrigger({
  asChild: _asChild,
  children,
}: {
  asChild?: boolean
  children: React.ReactNode
}) {
  return <>{children}</>
}

const sideToPlacement: Record<string, string> = {
  top: "top",
  bottom: "bottom",
  left: "left",
  right: "right",
}

function PopoverContent({
  className,
  align,
  side = "bottom",
  sideOffset,
  children,
  ...props
}: React.ComponentProps<typeof HPopover.Content> & {
  align?: "start" | "center" | "end"
  side?: "top" | "bottom" | "left" | "right"
  sideOffset?: number
}) {
  const placement = (
    align && align !== "center"
      ? `${sideToPlacement[side]} ${align}`
      : sideToPlacement[side]
  ) as React.ComponentProps<typeof HPopover.Content>["placement"]

  return (
    <HPopover.Content
      placement={placement}
      offset={sideOffset}
      className={cn(className)}
      {...props}
    >
      <HPopover.Dialog>{children}</HPopover.Dialog>
    </HPopover.Content>
  )
}

function PopoverAnchor({ children }: { children?: React.ReactNode }) {
  return <>{children}</>
}

export { Popover, PopoverTrigger, PopoverContent, PopoverAnchor }
