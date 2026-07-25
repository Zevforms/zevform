"use client"

import * as React from "react"
import { Header, ListBox, Select as HSelect } from "@heroui/react"

import { cn } from "@/lib/utils"

type SelectCtxType = {
  setPlaceholder: (p: React.ReactNode) => void
}

const SelectCtx = React.createContext<SelectCtxType>({ setPlaceholder: () => {} })

function Select({
  value,
  defaultValue,
  onValueChange,
  disabled,
  children,
  ...props
}: {
  value?: string
  defaultValue?: string
  // Method syntax keeps this bivariant like Radix's typings.
  onValueChange?(value: string): void
  disabled?: boolean
  children: React.ReactNode
} & Omit<React.ComponentProps<typeof HSelect>, "value" | "defaultValue" | "children">) {
  const [placeholder, setPlaceholder] = React.useState<React.ReactNode>(undefined)
  const ctx = React.useMemo(() => ({ setPlaceholder }), [])
  return (
    <SelectCtx.Provider value={ctx}>
      <HSelect
        selectedKey={value ?? undefined}
        defaultSelectedKey={defaultValue}
        onSelectionChange={(key) => {
          if (key != null) onValueChange?.(String(key))
        }}
        isDisabled={disabled}
        placeholder={typeof placeholder === "string" ? placeholder : undefined}
        {...props}
      >
        {children as never}
      </HSelect>
    </SelectCtx.Provider>
  )
}

function SelectGroup({ children }: { children: React.ReactNode }) {
  return <ListBox.Section>{children}</ListBox.Section>
}

function SelectValue({
  placeholder,
  className,
}: {
  placeholder?: React.ReactNode
  className?: string
}) {
  const { setPlaceholder } = React.useContext(SelectCtx)
  React.useEffect(() => {
    if (placeholder !== undefined) setPlaceholder(placeholder)
  }, [placeholder, setPlaceholder])
  return <HSelect.Value className={cn(className)} />
}

function SelectTrigger({
  className,
  children,
  size: _size,
  ...props
}: Omit<React.ComponentProps<typeof HSelect.Trigger>, "children"> & {
  size?: "sm" | "default"
  children?: React.ReactNode
}) {
  return (
    <HSelect.Trigger className={cn("shadow-none border border-border", className)} {...props}>
      {children}
      <HSelect.Indicator />
    </HSelect.Trigger>
  )
}

function SelectContent({
  className,
  children,
  position: _position,
  side: _side,
  align: _align,
  sideOffset: _sideOffset,
  ...props
}: React.ComponentProps<"div"> & {
  position?: string
  side?: string
  align?: string
  sideOffset?: number
}) {
  return (
    <HSelect.Popover className={cn(className)} {...(props as object)}>
      <ListBox>{children}</ListBox>
    </HSelect.Popover>
  )
}

function SelectLabel({ className, ...props }: React.ComponentProps<"div">) {
  return <Header className={cn("px-2 py-1.5 text-xs text-muted", className)} {...(props as object)} />
}

function SelectItem({
  className,
  children,
  value,
  disabled,
  textValue,
  ...props
}: React.ComponentProps<"div"> & { value: string; disabled?: boolean; textValue?: string }) {
  const resolvedTextValue =
    textValue ?? (typeof children === "string" ? children : undefined)
  return (
    <ListBox.Item
      id={value}
      textValue={resolvedTextValue}
      isDisabled={disabled}
      className={cn(className)}
      {...(props as object)}
    >
      {children}
      <ListBox.ItemIndicator />
    </ListBox.Item>
  )
}

function SelectSeparator({ className }: { className?: string }) {
  return <div className={cn("bg-border pointer-events-none -mx-1 my-1 h-px", className)} />
}

function SelectScrollUpButton(_props: { className?: string }) {
  return null
}

function SelectScrollDownButton(_props: { className?: string }) {
  return null
}

export {
  Select,
  SelectContent,
  SelectGroup,
  SelectItem,
  SelectLabel,
  SelectScrollDownButton,
  SelectScrollUpButton,
  SelectSeparator,
  SelectTrigger,
  SelectValue,
}
