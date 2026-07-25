"use client"

import * as React from "react"
import { Skeleton as HSkeleton } from "@heroui/react"

import { cn } from "@/lib/utils"

function Skeleton({ className, ...props }: React.ComponentProps<typeof HSkeleton>) {
  return <HSkeleton className={cn(className)} {...props} />
}

export { Skeleton }
