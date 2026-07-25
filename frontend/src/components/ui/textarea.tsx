"use client"

import * as React from "react"
import { TextArea as HTextArea } from "@heroui/react"

import { cn } from "@/lib/utils"

function Textarea({ className, ...props }: React.ComponentProps<typeof HTextArea>) {
  return <HTextArea className={cn("w-full shadow-none border border-border", className)} {...props} />
}

export { Textarea }
