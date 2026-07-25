"use client"

import * as React from "react"
import { Calendar as HCalendar } from "@heroui/react"
import { CalendarDate, getLocalTimeZone, today } from "@internationalized/date"

import { cn } from "@/lib/utils"

function dateToCalendarDate(date?: Date): CalendarDate | null {
  if (!date) return null
  return new CalendarDate(date.getFullYear(), date.getMonth() + 1, date.getDate())
}

function calendarDateToDate(value: CalendarDate | null): Date | undefined {
  if (!value) return undefined
  return value.toDate(getLocalTimeZone())
}

export interface CalendarProps {
  mode?: "single"
  selected?: Date
  onSelect?: (date: Date | undefined) => void
  initialFocus?: boolean
  className?: string
  disabled?: boolean
}

function Calendar({
  selected,
  onSelect,
  className,
  disabled,
}: CalendarProps) {
  return (
    <HCalendar
      aria-label="Date"
      value={dateToCalendarDate(selected)}
      onChange={(value) => onSelect?.(calendarDateToDate(value as CalendarDate | null))}
      defaultFocusedValue={dateToCalendarDate(selected) ?? today(getLocalTimeZone())}
      isDisabled={disabled}
      className={cn(className)}
    >
      <HCalendar.Header>
        <HCalendar.Heading />
        <HCalendar.NavButton slot="previous" />
        <HCalendar.NavButton slot="next" />
      </HCalendar.Header>
      <HCalendar.Grid>
        <HCalendar.GridHeader>
          {(day) => <HCalendar.HeaderCell>{day}</HCalendar.HeaderCell>}
        </HCalendar.GridHeader>
        <HCalendar.GridBody>
          {(date) => <HCalendar.Cell date={date} />}
        </HCalendar.GridBody>
      </HCalendar.Grid>
    </HCalendar>
  )
}

export { Calendar }
