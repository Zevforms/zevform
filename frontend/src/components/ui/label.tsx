"use client"

import * as React from "react"
import { Label as HLabel } from "@heroui/react"

import { cn } from "@/lib/utils"

function Label({ className, ...props }: React.ComponentProps<typeof HLabel>) {
  return <HLabel className={cn("block", className)} {...props} />
}

export { Label }
