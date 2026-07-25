"use client"

import * as React from "react"
import { Drawer } from "@heroui/react"

import { cn } from "@/lib/utils"

type SheetCtx = {
  open: boolean
  setOpen: (open: boolean) => void
}

const Ctx = React.createContext<SheetCtx>({ open: false, setOpen: () => {} })

function Sheet({
  open,
  defaultOpen,
  onOpenChange,
  children,
}: {
  open?: boolean
  defaultOpen?: boolean
  onOpenChange?: (open: boolean) => void
  children: React.ReactNode
}) {
  const [internal, setInternal] = React.useState(defaultOpen ?? false)
  const isControlled = open !== undefined
  const actualOpen = isControlled ? open : internal
  const setOpen = React.useCallback(
    (next: boolean) => {
      if (!isControlled) setInternal(next)
      onOpenChange?.(next)
    },
    [isControlled, onOpenChange]
  )
  return <Ctx.Provider value={{ open: actualOpen, setOpen }}>{children}</Ctx.Provider>
}

function SheetTrigger({
  asChild,
  children,
  ...props
}: {
  asChild?: boolean
  children: React.ReactNode
} & React.ComponentProps<"button">) {
  const { setOpen } = React.useContext(Ctx)
  if (asChild && React.isValidElement(children)) {
    const child = children as React.ReactElement<Record<string, unknown>>
    return React.cloneElement(child, {
      onClick: (e: React.MouseEvent) => {
        ;(child.props as { onClick?: (e: React.MouseEvent) => void }).onClick?.(e)
        setOpen(true)
      },
      onPress: (e: unknown) => {
        ;(child.props as { onPress?: (e: unknown) => void }).onPress?.(e)
        setOpen(true)
      },
    })
  }
  return (
    <button type="button" onClick={() => setOpen(true)} {...props}>
      {children}
    </button>
  )
}

function SheetClose({
  asChild,
  children,
  className,
  ...props
}: {
  asChild?: boolean
  children?: React.ReactNode
  className?: string
} & React.ComponentProps<"button">) {
  const { setOpen } = React.useContext(Ctx)
  if (asChild && React.isValidElement(children)) {
    const child = children as React.ReactElement<Record<string, unknown>>
    return React.cloneElement(child, {
      onClick: (e: React.MouseEvent) => {
        ;(child.props as { onClick?: (e: React.MouseEvent) => void }).onClick?.(e)
        setOpen(false)
      },
      onPress: (e: unknown) => {
        ;(child.props as { onPress?: (e: unknown) => void }).onPress?.(e)
        setOpen(false)
      },
    })
  }
  return (
    <button type="button" className={className} onClick={() => setOpen(false)} {...props}>
      {children}
    </button>
  )
}

function SheetContent({
  className,
  children,
  side = "right",
  showCloseButton = true,
  ...props
}: React.ComponentProps<"div"> & {
  side?: "top" | "right" | "bottom" | "left"
  showCloseButton?: boolean
}) {
  const { open, setOpen } = React.useContext(Ctx)
  return (
    <Drawer.Backdrop isOpen={open} onOpenChange={setOpen}>
      <Drawer.Content placement={side}>
        <Drawer.Dialog className={cn(className)} {...(props as object)}>
          {showCloseButton && <Drawer.CloseTrigger />}
          {children}
        </Drawer.Dialog>
      </Drawer.Content>
    </Drawer.Backdrop>
  )
}

function SheetHeader({ className, ...props }: React.ComponentProps<"div">) {
  return <Drawer.Header className={cn(className)} {...(props as object)} />
}

function SheetTitle({ className, ...props }: React.ComponentProps<"h2">) {
  return <Drawer.Heading className={cn(className)} {...(props as object)} />
}

function SheetDescription({ className, ...props }: React.ComponentProps<"p">) {
  return <p className={cn("text-sm text-muted", className)} {...props} />
}

function SheetFooter({ className, ...props }: React.ComponentProps<"div">) {
  return <Drawer.Footer className={cn(className)} {...(props as object)} />
}

export {
  Sheet,
  SheetTrigger,
  SheetClose,
  SheetContent,
  SheetHeader,
  SheetFooter,
  SheetTitle,
  SheetDescription,
}
