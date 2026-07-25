"use client"

import * as React from "react"
import { Dropdown, Header, Separator as HSeparator } from "@heroui/react"
import { Pressable } from "react-aria-components"

import { cn } from "@/lib/utils"

function DropdownMenu({
  open,
  defaultOpen,
  onOpenChange,
  children,
  modal: _modal,
}: {
  open?: boolean
  defaultOpen?: boolean
  onOpenChange?: (open: boolean) => void
  modal?: boolean
  children: React.ReactNode
}) {
  return (
    <Dropdown isOpen={open} defaultOpen={defaultOpen} onOpenChange={onOpenChange}>
      {children}
    </Dropdown>
  )
}

function DropdownMenuTrigger({
  asChild: _asChild,
  children,
}: {
  asChild?: boolean
  children: React.ReactNode
}) {
  // Pressable injects the menu-toggle press handlers into the child element
  // (works for native <button> triggers as well as HeroUI/RAC buttons).
  return <Pressable>{children as React.ComponentProps<typeof Pressable>["children"]}</Pressable>
}

const sideAlignToPlacement = (side = "bottom", align = "center") => {
  const alignPart = align === "center" ? "" : ` ${align}`
  return `${side}${alignPart}`
}

function DropdownMenuContent({
  className,
  align,
  side,
  sideOffset,
  forceMount: _forceMount,
  children,
  ...props
}: React.ComponentProps<"div"> & {
  align?: "start" | "center" | "end"
  side?: "top" | "bottom" | "left" | "right"
  sideOffset?: number
  forceMount?: boolean
}) {
  return (
    <Dropdown.Popover
      placement={sideAlignToPlacement(side, align) as never}
      offset={sideOffset}
      className={cn(className)}
    >
      <Dropdown.Menu {...(props as object)}>{children}</Dropdown.Menu>
    </Dropdown.Popover>
  )
}

function DropdownMenuGroup({ children }: { children: React.ReactNode }) {
  return <Dropdown.Section>{children}</Dropdown.Section>
}

function DropdownMenuItem({
  className,
  children,
  onClick,
  onSelect,
  disabled,
  variant,
  asChild,
  textValue,
  ...props
}: React.ComponentProps<"div"> & {
  onSelect?: (e: Event) => void
  disabled?: boolean
  inset?: boolean
  variant?: "default" | "destructive"
  asChild?: boolean
  textValue?: string
}) {
  const { inset: _inset, ...rest } = props as { inset?: boolean }

  // asChild is typically used to wrap a next/link — lift href/onClick onto the item.
  if (asChild && React.isValidElement(children)) {
    const child = children as React.ReactElement<{
      href?: string
      onClick?: (e: React.MouseEvent) => void
      children?: React.ReactNode
      className?: string
    }>
    return (
      <Dropdown.Item
        isDisabled={disabled}
        variant={variant === "destructive" ? "danger" : undefined}
        href={child.props.href}
        textValue={textValue}
        onAction={() => {
          child.props.onClick?.({} as React.MouseEvent)
          onClick?.({} as React.MouseEvent<HTMLDivElement>)
          onSelect?.(new Event("select"))
        }}
        className={cn(className, child.props.className)}
      >
        {child.props.children}
      </Dropdown.Item>
    )
  }

  return (
    <Dropdown.Item
      isDisabled={disabled}
      variant={variant === "destructive" ? "danger" : undefined}
      textValue={textValue}
      onAction={() => {
        onClick?.({} as React.MouseEvent<HTMLDivElement>)
        onSelect?.(new Event("select"))
      }}
      className={cn(className)}
      {...(rest as object)}
    >
      {children}
    </Dropdown.Item>
  )
}

function DropdownMenuCheckboxItem({
  className,
  children,
  checked,
  onCheckedChange,
  disabled,
}: {
  className?: string
  children: React.ReactNode
  checked?: boolean
  onCheckedChange?: (checked: boolean) => void
  disabled?: boolean
}) {
  return (
    <Dropdown.Item
      isDisabled={disabled}
      onAction={() => onCheckedChange?.(!checked)}
      className={cn(className)}
    >
      <span className="w-4 shrink-0">{checked ? "✓" : null}</span>
      {children}
    </Dropdown.Item>
  )
}

function DropdownMenuRadioGroup({
  children,
}: {
  value?: string
  onValueChange?: (value: string) => void
  children: React.ReactNode
}) {
  return <>{children}</>
}

function DropdownMenuRadioItem({
  className,
  children,
  ...props
}: React.ComponentProps<"div">) {
  return (
    <Dropdown.Item className={cn(className)} {...(props as object)}>
      {children}
    </Dropdown.Item>
  )
}

function DropdownMenuLabel({
  className,
  inset: _inset,
  ...props
}: React.ComponentProps<"div"> & { inset?: boolean }) {
  return <Header className={cn("px-2 py-1.5 text-sm font-medium", className)} {...(props as object)} />
}

function DropdownMenuSeparator({ className, ...props }: React.ComponentProps<"div">) {
  return <HSeparator className={cn("my-1", className)} {...(props as object)} />
}

function DropdownMenuShortcut({ className, ...props }: React.ComponentProps<"span">) {
  return (
    <span className={cn("ml-auto text-xs tracking-widest text-muted", className)} {...props} />
  )
}

function DropdownMenuSub({ children }: { children: React.ReactNode }) {
  return (
    <Dropdown.SubmenuTrigger>
      {children as React.ReactElement[]}
    </Dropdown.SubmenuTrigger>
  )
}

function DropdownMenuSubTrigger({
  className,
  children,
  inset: _inset,
  ...props
}: React.ComponentProps<"div"> & { inset?: boolean }) {
  return (
    <Dropdown.Item className={cn(className)} {...(props as object)}>
      {children}
      <Dropdown.SubmenuIndicator />
    </Dropdown.Item>
  )
}

function DropdownMenuSubContent({
  className,
  children,
  ...props
}: React.ComponentProps<"div">) {
  return (
    <Dropdown.Popover className={cn(className)}>
      <Dropdown.Menu {...(props as object)}>{children}</Dropdown.Menu>
    </Dropdown.Popover>
  )
}

function DropdownMenuPortal({ children }: { children: React.ReactNode }) {
  return <>{children}</>
}

export {
  DropdownMenu,
  DropdownMenuPortal,
  DropdownMenuTrigger,
  DropdownMenuContent,
  DropdownMenuGroup,
  DropdownMenuLabel,
  DropdownMenuItem,
  DropdownMenuCheckboxItem,
  DropdownMenuRadioGroup,
  DropdownMenuRadioItem,
  DropdownMenuSeparator,
  DropdownMenuShortcut,
  DropdownMenuSub,
  DropdownMenuSubTrigger,
  DropdownMenuSubContent,
}
