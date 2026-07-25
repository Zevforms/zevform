"use client"

import * as React from "react"
import { Tabs as HTabs } from "@heroui/react"

import { cn } from "@/lib/utils"

function Tabs({
  className,
  value,
  defaultValue,
  onValueChange,
  children,
  ...props
}: React.ComponentProps<"div"> & {
  value?: string
  defaultValue?: string
  // Method syntax keeps this bivariant like Radix's typings.
  onValueChange?(value: string): void
}) {
  return (
    <HTabs
      selectedKey={value}
      defaultSelectedKey={defaultValue}
      onSelectionChange={(key) => onValueChange?.(String(key))}
      className={cn("flex flex-col gap-2", className)}
      {...(props as object)}
    >
      {children}
    </HTabs>
  )
}

function TabsList({ className, children, ...props }: React.ComponentProps<"div">) {
  return (
    <HTabs.ListContainer className={cn(className)} {...(props as object)}>
      <HTabs.List>{children}</HTabs.List>
    </HTabs.ListContainer>
  )
}

function TabsTrigger({
  className,
  value,
  children,
  disabled,
  ...props
}: React.ComponentProps<"button"> & { value: string }) {
  return (
    <HTabs.Tab id={value} isDisabled={disabled} className={cn(className)} {...(props as object)}>
      {children}
      <HTabs.Indicator />
    </HTabs.Tab>
  )
}

function TabsContent({
  className,
  value,
  children,
  ...props
}: React.ComponentProps<"div"> & { value: string }) {
  return (
    <HTabs.Panel id={value} className={cn(className)} {...(props as object)}>
      {children}
    </HTabs.Panel>
  )
}

export { Tabs, TabsList, TabsTrigger, TabsContent }
