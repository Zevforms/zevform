"use client"

import * as React from "react"
import { Separator as HSeparator } from "@heroui/react"

import { cn } from "@/lib/utils"

function Separator({
  className,
  orientation = "horizontal",
  decorative: _decorative,
  ...props
}: React.ComponentProps<typeof HSeparator> & { decorative?: boolean }) {
  return (
    <HSeparator orientation={orientation} className={cn(className)} {...props} />
  )
}

export { Separator }
