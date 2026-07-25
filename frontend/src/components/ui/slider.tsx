"use client"

import * as React from "react"
import { Slider as HSlider } from "@heroui/react"

import { cn } from "@/lib/utils"

export interface SliderProps
  extends Omit<
    React.ComponentProps<typeof HSlider>,
    "value" | "defaultValue" | "onChange"
  > {
  value?: number[] | number
  defaultValue?: number[] | number
  // Method syntax keeps this bivariant like Radix's typings.
  onValueChange?(value: number[]): void
  disabled?: boolean
  min?: number
  max?: number
}

function Slider({
  className,
  value,
  defaultValue,
  onValueChange,
  disabled,
  min,
  max,
  ...props
}: SliderProps) {
  const toHero = (v?: number[] | number) => (Array.isArray(v) ? (v.length === 1 ? v[0] : v) : v)

  return (
    <HSlider
      value={toHero(value)}
      defaultValue={toHero(defaultValue)}
      onChange={(v: number | number[]) => onValueChange?.(Array.isArray(v) ? v : [v])}
      isDisabled={disabled ?? props.isDisabled}
      minValue={min}
      maxValue={max}
      className={cn(className)}
      {...props}
    >
      <HSlider.Track>
        <HSlider.Fill />
        <HSlider.Thumb />
      </HSlider.Track>
    </HSlider>
  )
}

export { Slider }
