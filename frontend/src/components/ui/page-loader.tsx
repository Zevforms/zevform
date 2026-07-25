"use client"

import { Spinner } from "@heroui/react"

export function PageLoader() {
  return (
    <div className="flex items-center justify-center min-h-100">
      <Spinner size="sm" />
    </div>
  )
}
