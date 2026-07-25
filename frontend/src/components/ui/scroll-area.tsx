"use client"

import * as React from "react"
import { ScrollShadow } from "@heroui/react"

import { cn } from "@/lib/utils"

function ScrollArea({
  className,
  children,
  ...props
}: React.ComponentProps<typeof ScrollShadow>) {
  return (
    <ScrollShadow className={cn("overflow-auto", className)} {...props}>
      {children}
    </ScrollShadow>
  )
}

function ScrollBar(_props: { orientation?: "vertical" | "horizontal"; className?: string }) {
  return null
}

export { ScrollArea, ScrollBar }
