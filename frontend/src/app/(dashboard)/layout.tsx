import { cookies } from 'next/headers'
import { SidebarProvider } from '@/components/ui/sidebar'
import { AppSidebar } from '@/components/app/app-sidebar'
import { ContentContainer } from '@/components/app/dashboard/content-container'

export default async function DashboardLayout({
  children,
}: {
  children: React.ReactNode
}) {
  const cookieStore = await cookies()
  const defaultOpen = cookieStore.get('sidebar_state')?.value !== 'false'

  return (
    <div className="h-svh overflow-hidden">
    <SidebarProvider defaultOpen={defaultOpen} className="h-full max-h-full! min-h-0! overflow-hidden">
      <AppSidebar />
      <div className="flex-1 h-full overflow-auto pt-9 bg-[#fafafa] dark:bg-background">
        <ContentContainer>
          {children}
        </ContentContainer>
      </div>
    </SidebarProvider>
    </div>
  )
}
