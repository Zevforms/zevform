"use client"

import * as React from "react"
import { Button as HButton } from "@heroui/react"

import { cn } from "@/lib/utils"

type ShadVariant =
  | "default"
  | "destructive"
  | "outline"
  | "secondary"
  | "ghost"
  | "link"

type ShadSize =
  | "default"
  | "xs"
  | "sm"
  | "lg"
  | "icon"
  | "icon-xs"
  | "icon-sm"
  | "icon-lg"

const variantMap: Record<ShadVariant, React.ComponentProps<typeof HButton>["variant"]> = {
  default: "primary",
  destructive: "danger",
  outline: "outline",
  secondary: "secondary",
  ghost: "ghost",
  link: "ghost",
}

const sizeMap: Record<ShadSize, { size: "sm" | "md" | "lg"; iconOnly: boolean; extra?: string }> = {
  default: { size: "md", iconOnly: false },
  xs: { size: "sm", iconOnly: false, extra: "h-6 px-2 text-xs" },
  sm: { size: "sm", iconOnly: false },
  lg: { size: "lg", iconOnly: false },
  icon: { size: "md", iconOnly: true },
  "icon-xs": { size: "sm", iconOnly: true, extra: "size-6 [&_svg:not([class*='size-'])]:size-3" },
  "icon-sm": { size: "sm", iconOnly: true },
  "icon-lg": { size: "lg", iconOnly: true },
}

export interface ButtonProps
  extends Omit<React.ComponentProps<typeof HButton>, "variant" | "size" | "onClick"> {
  variant?: ShadVariant
  size?: ShadSize
  asChild?: boolean
  disabled?: boolean
  title?: string
  // Permissive like native onClick (allows implicit returns from arrow fns).
  onClick?(event: React.MouseEvent<HTMLButtonElement>): unknown
}

function Button({
  className,
  variant = "default",
  size = "default",
  asChild = false,
  disabled,
  children,
  ...props
}: ButtonProps) {
  const mappedSize = sizeMap[size] ?? sizeMap.default
  const mappedVariant = variantMap[variant] ?? "primary"

  const heroProps = {
    variant: mappedVariant,
    size: mappedSize.size,
    isIconOnly: mappedSize.iconOnly,
    isDisabled: disabled ?? props.isDisabled,
    className: cn(
      variant === "default" && "min-h-10 px-5 text-base font-medium",
      variant === "secondary" &&
        "min-h-10 rounded-xl bg-[#f4f3f1] px-5 text-base font-medium text-[#2b2b2b] shadow-none hover:bg-[#eceae7] data-[hover=true]:bg-[#eceae7] dark:bg-[#242424] dark:text-[#f5f5f5] dark:hover:bg-[#303030] dark:data-[hover=true]:bg-[#303030]",
      variant === "link" && "h-auto px-0 underline-offset-4 hover:underline",
      mappedSize.extra,
      className
    ),
    ...props,
  } as React.ComponentProps<typeof HButton>

  if (asChild && React.isValidElement(children)) {
    const child = children as React.ReactElement<Record<string, unknown>>
    const renderFn = ((renderProps: Record<string, unknown>) =>
      React.cloneElement(child, {
        ...renderProps,
        className: cn(
          (renderProps as { className?: string }).className,
          (child.props as { className?: string }).className
        ),
      })) as unknown as React.ComponentProps<typeof HButton>["render"]
    return <HButton {...heroProps} render={renderFn} />
  }

  return <HButton {...heroProps}>{children}</HButton>
}

// Legacy compat: some code may import buttonVariants for class generation.
function buttonVariants({
  variant = "default",
  size = "default",
  className,
}: {
  variant?: ShadVariant
  size?: ShadSize
  className?: string
} = {}) {
  return cn(
    "inline-flex shrink-0 items-center justify-center gap-2 rounded-md text-sm font-medium whitespace-nowrap transition-all outline-none disabled:pointer-events-none disabled:opacity-50",
    variant === "default" && "min-h-10 px-5 text-base",
    variant === "secondary" &&
      "min-h-10 rounded-xl bg-[#f4f3f1] px-5 text-base text-[#2b2b2b] shadow-none hover:bg-[#eceae7] dark:bg-[#242424] dark:text-[#f5f5f5] dark:hover:bg-[#303030]",
    variant === "link" && "underline-offset-4 hover:underline",
    size === "icon" && "size-9",
    className
  )
}

export { Button, buttonVariants }
