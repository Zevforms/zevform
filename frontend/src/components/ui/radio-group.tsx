"use client"

import * as React from "react"
import { Radio, RadioGroup as HRadioGroup } from "@heroui/react"

import { cn } from "@/lib/utils"

export interface RadioGroupProps
  extends Omit<React.ComponentProps<typeof HRadioGroup>, "onChange"> {
  // Method syntax keeps this bivariant like Radix's typings.
  onValueChange?(value: string): void
  disabled?: boolean
}

function RadioGroup({ className, onValueChange, disabled, ...props }: RadioGroupProps) {
  return (
    <HRadioGroup
      onChange={onValueChange}
      isDisabled={disabled ?? props.isDisabled}
      className={cn("grid gap-3", className)}
      {...props}
    />
  )
}

export interface RadioGroupItemProps
  extends Omit<React.ComponentProps<typeof Radio>, "children"> {
  children?: React.ReactNode
}

function RadioGroupItem({ className, children, ...props }: RadioGroupItemProps) {
  return (
    <Radio className={cn(className)} {...props}>
      <Radio.Content>
        <Radio.Control>
          <Radio.Indicator />
        </Radio.Control>
        {children}
      </Radio.Content>
    </Radio>
  )
}

export { RadioGroup, RadioGroupItem }
