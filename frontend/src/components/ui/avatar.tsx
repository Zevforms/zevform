"use client"

import * as React from "react"
import { Avatar as HAvatar } from "@heroui/react"

import { cn } from "@/lib/utils"

function Avatar({ className, ...props }: React.ComponentProps<typeof HAvatar>) {
  return <HAvatar className={cn(className)} {...props} />
}

function AvatarImage({ className, ...props }: React.ComponentProps<typeof HAvatar.Image>) {
  return <HAvatar.Image className={cn(className)} {...props} />
}

function AvatarFallback({ className, ...props }: React.ComponentProps<typeof HAvatar.Fallback>) {
  return <HAvatar.Fallback className={cn(className)} {...props} />
}

export { Avatar, AvatarImage, AvatarFallback }
