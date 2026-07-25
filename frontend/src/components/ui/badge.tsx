"use client"

import * as React from "react"
import { Chip } from "@heroui/react"

import { cn } from "@/lib/utils"

type ShadBadgeVariant = "default" | "secondary" | "destructive" | "outline"

const variantMap: Record<
  ShadBadgeVariant,
  Pick<React.ComponentProps<typeof Chip>, "color" | "variant">
> = {
  default: { color: "accent", variant: "primary" },
  secondary: { color: "default", variant: "soft" },
  destructive: { color: "danger", variant: "primary" },
  outline: { color: "default", variant: "tertiary" },
}

export interface BadgeProps
  extends Omit<React.ComponentProps<typeof Chip>, "color" | "variant"> {
  variant?: ShadBadgeVariant
}

function Badge({ className, variant = "default", ...props }: BadgeProps) {
  const mapped = variantMap[variant] ?? variantMap.default
  return <Chip size="sm" {...mapped} className={cn(className)} {...props} />
}

// Legacy compat for class-based usage.
function badgeVariants({ className }: { variant?: ShadBadgeVariant; className?: string } = {}) {
  return cn(
    "inline-flex w-fit shrink-0 items-center justify-center gap-1 rounded-full border px-2 py-0.5 text-xs font-medium whitespace-nowrap",
    className
  )
}

export { Badge, badgeVariants }
