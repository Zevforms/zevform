"use client"

import * as React from "react"
import { Input as HInput } from "@heroui/react"

import { cn } from "@/lib/utils"

function Input({ className, ...props }: React.ComponentProps<typeof HInput>) {
  return <HInput className={cn("w-full shadow-none border border-border", className)} {...props} />
}

export { Input }
