"use client"

import * as React from "react"
import { Checkbox as HCheckbox } from "@heroui/react"

import { cn } from "@/lib/utils"

export interface CheckboxProps
  extends Omit<React.ComponentProps<typeof HCheckbox>, "isSelected" | "onChange" | "children"> {
  checked?: boolean | "indeterminate"
  defaultChecked?: boolean
  onCheckedChange?: (checked: boolean) => void
  disabled?: boolean
}

function Checkbox({
  className,
  checked,
  defaultChecked,
  onCheckedChange,
  disabled,
  ...props
}: CheckboxProps) {
  return (
    <HCheckbox
      isSelected={checked === "indeterminate" ? false : checked}
      isIndeterminate={checked === "indeterminate"}
      defaultSelected={defaultChecked}
      onChange={onCheckedChange}
      isDisabled={disabled ?? props.isDisabled}
      className={cn(className)}
      {...props}
    >
      <HCheckbox.Content>
        <HCheckbox.Control>
          <HCheckbox.Indicator />
        </HCheckbox.Control>
      </HCheckbox.Content>
    </HCheckbox>
  )
}

export { Checkbox }
