"use client"

import * as React from "react"
import { AlertDialog as HAlertDialog, Button as HButton } from "@heroui/react"

import { cn } from "@/lib/utils"

type AlertCtx = {
  open: boolean
  setOpen: (open: boolean) => void
}

const Ctx = React.createContext<AlertCtx>({ open: false, setOpen: () => {} })

function AlertDialog({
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

function AlertDialogTrigger({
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

function AlertDialogContent({
  className,
  children,
  ...props
}: React.ComponentProps<"div">) {
  const { open, setOpen } = React.useContext(Ctx)
  return (
    <HAlertDialog.Backdrop isOpen={open} onOpenChange={setOpen}>
      <HAlertDialog.Container>
        <HAlertDialog.Dialog className={cn(className)} {...(props as object)}>
          {children}
        </HAlertDialog.Dialog>
      </HAlertDialog.Container>
    </HAlertDialog.Backdrop>
  )
}

function AlertDialogHeader({ className, ...props }: React.ComponentProps<"div">) {
  return <HAlertDialog.Header className={cn(className)} {...(props as object)} />
}

function AlertDialogTitle({ className, ...props }: React.ComponentProps<"h2">) {
  return <HAlertDialog.Heading className={cn(className)} {...(props as object)} />
}

function AlertDialogDescription({ className, ...props }: React.ComponentProps<"p">) {
  return <p className={cn("text-sm text-muted", className)} {...props} />
}

function AlertDialogFooter({ className, ...props }: React.ComponentProps<"div">) {
  return <HAlertDialog.Footer className={cn(className)} {...(props as object)} />
}

function AlertDialogAction({
  className,
  children,
  onClick,
  ...props
}: React.ComponentProps<"button">) {
  const { setOpen } = React.useContext(Ctx)
  return (
    <HButton
      className={cn(className)}
      onPress={() => {
        onClick?.({} as React.MouseEvent<HTMLButtonElement>)
        setOpen(false)
      }}
      {...(props as object)}
    >
      {children}
    </HButton>
  )
}

function AlertDialogCancel({
  className,
  children,
  onClick,
  ...props
}: React.ComponentProps<"button">) {
  const { setOpen } = React.useContext(Ctx)
  return (
    <HButton
      variant="secondary"
      className={cn(className)}
      onPress={() => {
        onClick?.({} as React.MouseEvent<HTMLButtonElement>)
        setOpen(false)
      }}
      {...(props as object)}
    >
      {children}
    </HButton>
  )
}

export {
  AlertDialog,
  AlertDialogTrigger,
  AlertDialogContent,
  AlertDialogHeader,
  AlertDialogFooter,
  AlertDialogTitle,
  AlertDialogDescription,
  AlertDialogAction,
  AlertDialogCancel,
}
