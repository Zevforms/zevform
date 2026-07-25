'use client'

import { useEffect } from 'react'
import { SidebarProvider } from '@/components/ui/sidebar'
import { SettingsSidebar } from '@/components/app/settings/settings-sidebar'
import { useWorkspace } from '@/store/workspace'
import { apiFetch } from '@/lib/api'

export default function SettingsLayout({
  children,
}: {
  children: React.ReactNode
}) {
  const { setWorkspaces, refreshTrigger } = useWorkspace()

  // Fetch workspaces so isLoading gets set to false
  // (AppSidebar does this on dashboard pages, but settings uses SettingsSidebar)
  useEffect(() => {
    const fetchWorkspaces = async () => {
      try {
        const response = await apiFetch('/api/workspaces')
        if (response.ok) {
          const data = await response.json()
          setWorkspaces(data.workspaces || [])
        }
      } catch (error) {
        console.error('Failed to fetch workspaces:', error)
      }
    }
    fetchWorkspaces()
  }, [setWorkspaces, refreshTrigger])

  return (
    <SidebarProvider open={true} onOpenChange={() => {}} className="h-svh max-h-svh! min-h-0! overflow-hidden">
      <SettingsSidebar />
      <div className="flex-1 h-full overflow-auto flex justify-center bg-[#fafafa] dark:bg-background">
        <div className="w-full max-w-250 pt-16">
          {children}
        </div>
      </div>
    </SidebarProvider>
  )
}
