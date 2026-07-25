"use client"

import { Toast } from "@heroui/react"

// HeroUI toast provider. Position/theme are handled by HeroUI defaults.
const Toaster = (_props: { position?: string; theme?: string; richColors?: boolean }) => {
  return <Toast.Provider />
}

export { Toaster }
