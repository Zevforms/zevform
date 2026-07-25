"use client"

import * as React from "react"
import { ProgressBar } from "@heroui/react"

import { cn } from "@/lib/utils"

function Progress({
  className,
  value,
  ...props
}: React.ComponentProps<typeof ProgressBar>) {
  return (
    <ProgressBar value={value ?? 0} className={cn(className)} {...props}>
      <ProgressBar.Track>
        <ProgressBar.Fill />
      </ProgressBar.Track>
    </ProgressBar>
  )
}

export { Progress }
