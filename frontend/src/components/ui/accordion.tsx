"use client"

import * as React from "react"
import { Accordion as HAccordion } from "@heroui/react"

import { cn } from "@/lib/utils"

function Accordion({
  className,
  type: _type,
  collapsible: _collapsible,
  children,
  ...props
}: React.ComponentProps<"div"> & {
  type?: "single" | "multiple"
  collapsible?: boolean
}) {
  return (
    <HAccordion className={cn(className)} {...(props as object)}>
      {children}
    </HAccordion>
  )
}

function AccordionItem({
  className,
  value: _value,
  children,
  ...props
}: React.ComponentProps<"div"> & { value: string }) {
  return (
    <HAccordion.Item className={cn(className)} {...(props as object)}>
      {children}
    </HAccordion.Item>
  )
}

function AccordionTrigger({ className, children, ...props }: React.ComponentProps<"button">) {
  return (
    <HAccordion.Heading>
      <HAccordion.Trigger className={cn(className)} {...(props as object)}>
        {children}
        <HAccordion.Indicator />
      </HAccordion.Trigger>
    </HAccordion.Heading>
  )
}

function AccordionContent({ className, children, ...props }: React.ComponentProps<"div">) {
  return (
    <HAccordion.Panel {...(props as object)}>
      <HAccordion.Body className={cn(className)}>{children}</HAccordion.Body>
    </HAccordion.Panel>
  )
}

export { Accordion, AccordionItem, AccordionTrigger, AccordionContent }
