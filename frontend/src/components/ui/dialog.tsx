"use client"

import * as React from "react"
import { Modal } from "@heroui/react"

import { cn } from "@/lib/utils"

type DialogCtx = {
  open: boolean
  setOpen: (open: boolean) => void
}

const Ctx = React.createContext<DialogCtx>({ open: false, setOpen: () => {} })

function Dialog({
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

function DialogTrigger({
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
      // Support HeroUI Buttons rendered via our adapter (React Aria uses onPress)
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

function DialogPortal({ children }: { children: React.ReactNode }) {
  return <>{children}</>
}

function DialogOverlay(_props: { className?: string }) {
  return null
}

function DialogClose({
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

function DialogContent({
  className,
  children,
  showCloseButton = true,
  onInteractOutside,
  onOpenAutoFocus,
  onPointerDownOutside,
  ...props
}: React.ComponentProps<"div"> & {
  showCloseButton?: boolean
  onInteractOutside?: (e: Event) => void
  onOpenAutoFocus?: (e: Event) => void
  onPointerDownOutside?: (e: Event) => void
}) {
  const { open, setOpen } = React.useContext(Ctx)
  return (
    <Modal.Backdrop isOpen={open} onOpenChange={setOpen}>
      <Modal.Container>
        <Modal.Dialog className={cn(className)} {...(props as object)}>
          {showCloseButton && <Modal.CloseTrigger />}
          {children}
        </Modal.Dialog>
      </Modal.Container>
    </Modal.Backdrop>
  )
}

function DialogHeader({ className, ...props }: React.ComponentProps<"div">) {
  return <Modal.Header className={cn(className)} {...(props as object)} />
}

function DialogTitle({ className, ...props }: React.ComponentProps<"h2">) {
  return <Modal.Heading className={cn(className)} {...(props as object)} />
}

function DialogDescription({ className, ...props }: React.ComponentProps<"p">) {
  return <p className={cn("text-sm text-muted", className)} {...props} />
}

function DialogFooter({ className, ...props }: React.ComponentProps<"div">) {
  return <Modal.Footer className={cn(className)} {...(props as object)} />
}

export {
  Dialog,
  DialogClose,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogOverlay,
  DialogPortal,
  DialogTitle,
  DialogTrigger,
}
