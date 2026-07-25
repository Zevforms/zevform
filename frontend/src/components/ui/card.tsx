"use client"

import * as React from "react"
import { Card as HCard } from "@heroui/react"

import { cn } from "@/lib/utils"

function Card({ className, ...props }: React.ComponentProps<typeof HCard>) {
  return <HCard className={cn("shadow-none border border-border", className)} {...props} />
}

function CardHeader({ className, ...props }: React.ComponentProps<typeof HCard.Header>) {
  return <HCard.Header className={cn(className)} {...props} />
}

function CardTitle({ className, ...props }: React.ComponentProps<typeof HCard.Title>) {
  return <HCard.Title className={cn(className)} {...props} />
}

function CardDescription({
  className,
  ...props
}: React.ComponentProps<typeof HCard.Description>) {
  return <HCard.Description className={cn(className)} {...props} />
}

function CardAction({ className, ...props }: React.ComponentProps<"div">) {
  return (
    <div
      className={cn("col-start-2 row-span-2 row-start-1 self-start justify-self-end", className)}
      {...props}
    />
  )
}

function CardContent({ className, ...props }: React.ComponentProps<typeof HCard.Content>) {
  return <HCard.Content className={cn(className)} {...props} />
}

function CardFooter({ className, ...props }: React.ComponentProps<typeof HCard.Footer>) {
  return <HCard.Footer className={cn(className)} {...props} />
}

export { Card, CardHeader, CardFooter, CardTitle, CardAction, CardDescription, CardContent }
