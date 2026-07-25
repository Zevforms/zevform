'use client'

import * as React from 'react'
import Link from 'next/link'
import Image from 'next/image'
import { usePathname, useRouter } from 'next/navigation'
import { IconHome, IconLayoutDashboard, IconChart1, IconSettingsGear1, IconArrowBoxLeft, IconChevronGrabberVertical, IconCheckmark1, IconPlusLarge, IconFolder1, IconGlobe, IconCode, IconSparkle } from '@central-icons-react/round-outlined-radius-3-stroke-1.5'

import {
  Sidebar,
  SidebarContent,
  SidebarFooter,
  SidebarGroup,
  SidebarGroupContent,
  SidebarHeader,
  SidebarMenu,
  SidebarMenuButton,
  SidebarMenuItem,
  SidebarTrigger,
  useSidebar,
} from '@/components/ui/sidebar'
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu'
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar'
import { auth, clearTokens, apiFetch } from '@/lib/api'
import { useAuth } from '@/store/auth'
import { useWorkspace } from '@/store/workspace'
import { CreateWorkspaceModal } from '@/components/app/workspace/create-workspace-modal'


const navItems = [
  {
    title: 'Home',
    url: '/home',
    icon: IconHome,
  },
  {
    title: 'Forms',
    url: '/forms',
    icon: IconLayoutDashboard,
  },
  {
    title: 'Templates',
    url: '/templates',
    icon: IconSparkle,
  },
  {
    title: 'Analytics',
    url: '/analytics',
    icon: IconChart1,
  },
]

export function AppSidebar() {
  const pathname = usePathname()
  const router = useRouter()
  const { user, setUser } = useAuth()
  const { workspaces, activeWorkspace, setWorkspaces, setActiveWorkspace, isLoading, refreshTrigger } = useWorkspace()
  const { isMobile, state: sidebarState } = useSidebar()
  const [createWorkspaceOpen, setCreateWorkspaceOpen] = React.useState(false)



  // Fetch workspaces on mount and when refresh is triggered
  React.useEffect(() => {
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

  React.useEffect(() => {
    const getUser = async () => {
      const userData = await auth.me()
      if (userData) {
        setUser(userData)
      }
    }
    getUser()
  }, [setUser])

  const handleLogout = async () => {
    clearTokens()
    setUser(null)
    router.push('/login')
  }

  const getInitials = (email: string) => {
    return email.slice(0, 2).toUpperCase()
  }

  return (
    <>
    <Sidebar collapsible="icon">
      <SidebarHeader>
        <div className="flex items-center justify-between">
          <SidebarMenu className="flex-1">
            <SidebarMenuItem>
            <DropdownMenu>
              <DropdownMenuTrigger asChild>
                <SidebarMenuButton
                  size="lg"
                  className="data-[state=open]:bg-sidebar-accent data-[state=open]:text-sidebar-default-foreground"
                >
                  <div className="flex size-8 shrink-0 items-center justify-center rounded-lg overflow-hidden border">
                    {activeWorkspace?.icon?.startsWith('http') ? (
                      <Image
                        src={activeWorkspace.icon}
                        alt={activeWorkspace.name}
                        width={32}
                        height={32}
                        className="object-cover"
                      />
                    ) : (
                      <Image
                        src="/logo.svg"
                        alt="Zevform"
                        width={20}
                        height={20}

                      />
                    )}
                  </div>
                  <div className="grid flex-1 text-left text-sm leading-tight group-data-[collapsible=icon]:hidden">
                    <span className="truncate font-semibold">{activeWorkspace?.name || 'Zevform'}</span>
                    <span className="truncate text-xs text-muted">
                      {isLoading ? 'Loading...' : 'Workspace'}
                    </span>
                  </div>
                  <IconChevronGrabberVertical className="ml-auto size-4 group-data-[collapsible=icon]:hidden" />
                </SidebarMenuButton>
              </DropdownMenuTrigger>
              <DropdownMenuContent
                className="w-[--radix-dropdown-menu-trigger-width] min-w-56 rounded-2xl"
                align="start"
                side={isMobile ? 'bottom' : 'right'}
                sideOffset={4}
              >
                <DropdownMenuLabel className="text-xs text-muted">
                  Workspaces
                </DropdownMenuLabel>
                {workspaces.length === 0 && !isLoading && (
                  <div className="px-2 py-3 text-center text-xs text-muted">
                    No workspaces yet
                  </div>
                )}
                {workspaces.map((workspace) => (
                  <DropdownMenuItem
                    key={workspace.id}
                    onClick={() => setActiveWorkspace(workspace)}
                    className="gap-2 p-2"
                  >
                    <div className="flex size-6 items-center justify-center rounded-sm border overflow-hidden">
                      {workspace.icon?.startsWith('http') ? (
                        <Image
                          src={workspace.icon}
                          alt={workspace.name}
                          width={24}
                          height={24}
                          className="object-cover"
                        />
                      ) : (
                        <IconFolder1 className="size-4 text-muted" />
                      )}
                    </div>
                    <span className="flex-1">{workspace.name}</span>
                    {activeWorkspace?.id === workspace.id && (
                      <IconCheckmark1 className="size-4" />
                    )}
                  </DropdownMenuItem>
                ))}
                <DropdownMenuSeparator />
                <DropdownMenuItem 
                  className="gap-2 p-2"
                  onClick={() => setCreateWorkspaceOpen(true)}
                >
                  <div className="flex size-6 items-center justify-center rounded-md border bg-background">
                    <IconPlusLarge className="size-4" />
                  </div>
                  <span className="text-muted">Add workspace</span>
                </DropdownMenuItem>
                <DropdownMenuSeparator />
                <DropdownMenuItem 
                  className="gap-2 p-2 cursor-pointer"
                  onClick={() => router.push('/settings')}
                >
                  <IconSettingsGear1 className="size-4" />
                  <span>Settings</span>
                </DropdownMenuItem>
                <DropdownMenuSeparator />
                <DropdownMenuItem onClick={handleLogout} className="gap-2 p-2">
                  <IconArrowBoxLeft className="size-4" />
                  <span>Log out</span>
                </DropdownMenuItem>
              </DropdownMenuContent>
            </DropdownMenu>
          </SidebarMenuItem>
          </SidebarMenu>
          <SidebarTrigger className="size-7 shrink-0 group-data-[collapsible=icon]:hidden" />
        </div>
      </SidebarHeader>

      <SidebarContent>
        <SidebarGroup>
          <SidebarGroupContent>
            <SidebarMenu>
              {sidebarState === 'collapsed' && (
                <SidebarMenuItem>
                  <SidebarTrigger className="size-8 w-full" />
                </SidebarMenuItem>
              )}
              {navItems.map((item) => (
                <SidebarMenuItem key={item.title}>
                  <SidebarMenuButton
                    asChild
                    isActive={pathname === item.url}
                    tooltip={item.title}
                  >
                    <Link href={item.url}>
                      <item.icon />
                      <span>{item.title}</span>
                    </Link>
                  </SidebarMenuButton>
                </SidebarMenuItem>
              ))}
              <SidebarMenuItem>
                <SidebarMenuButton
                  asChild
                  isActive={pathname === '/domains'}
                  tooltip="Domains"
                >
                  <Link href="/domains">
                    <IconGlobe />
                    <span>Domains</span>
                  </Link>
                </SidebarMenuButton>
              </SidebarMenuItem>
              <SidebarMenuItem>
                <SidebarMenuButton
                  asChild
                  isActive={pathname === '/api'}
                  tooltip="API"
                >
                  <Link href="/api">
                    <IconCode />
                    <span>API</span>
                  </Link>
                </SidebarMenuButton>
              </SidebarMenuItem>
              <SidebarMenuItem>
                <SidebarMenuButton
                  asChild
                  isActive={pathname.startsWith('/settings')}
                  tooltip="Settings"
                >
                  <Link href="/settings/profile">
                    <IconSettingsGear1 />
                    <span>Settings</span>
                  </Link>
                </SidebarMenuButton>
              </SidebarMenuItem>
            </SidebarMenu>
          </SidebarGroupContent>
        </SidebarGroup>
      </SidebarContent>

      <SidebarFooter>
        <SidebarMenu>
          <SidebarMenuItem>
            <DropdownMenu>
              <DropdownMenuTrigger asChild>
                <SidebarMenuButton
                  size="lg"
                  className="data-[state=open]:bg-sidebar-accent data-[state=open]:text-sidebar-default-foreground"
                >
                  <Avatar className="h-8 w-8 rounded-lg">
                    <AvatarImage src={user?.user_metadata?.avatar_url} />
                    <AvatarFallback className="rounded-lg bg-foreground text-background text-xs">
                      {user?.email ? getInitials(user.email) : 'U'}
                    </AvatarFallback>
                  </Avatar>
                  <div className="grid flex-1 text-left text-sm leading-tight">
                    <span className="truncate font-semibold">
                      {user?.user_metadata?.full_name || user?.email?.split('@')[0] || 'User'}
                    </span>
                    <span className="truncate text-xs text-muted">
                      {user?.email || ''}
                    </span>
                  </div>
                  <IconChevronGrabberVertical className="ml-auto size-4" />
                </SidebarMenuButton>
              </DropdownMenuTrigger>
              <DropdownMenuContent
                className="w-[--radix-dropdown-menu-trigger-width] min-w-56 rounded-2xl"
                side={isMobile ? 'bottom' : 'right'}
                align="end"
                sideOffset={4}
              >
                <DropdownMenuLabel className="p-0 font-normal">
                  <div className="flex items-center gap-2 px-1 py-1.5 text-left text-sm">
                    <Avatar className="h-8 w-8 rounded-lg">
                      <AvatarImage src={user?.user_metadata?.avatar_url} />
                      <AvatarFallback className="rounded-lg bg-foreground text-background text-xs">
                        {user?.email ? getInitials(user.email) : 'U'}
                      </AvatarFallback>
                    </Avatar>
                    <div className="grid flex-1 text-left text-sm leading-tight">
                      <span className="truncate font-semibold">
                        {user?.user_metadata?.full_name || user?.email?.split('@')[0] || 'User'}
                      </span>
                      <span className="truncate text-xs text-muted">
                        {user?.email || ''}
                      </span>
                    </div>
                  </div>
                </DropdownMenuLabel>
                <DropdownMenuSeparator />
                <DropdownMenuItem 
                  className="gap-2 cursor-pointer"
                  onClick={() => router.push('/settings/profile')}
                >
                  <IconSettingsGear1 className="size-4" />
                  <span>Settings</span>
                </DropdownMenuItem>
                <DropdownMenuSeparator />
                <DropdownMenuItem onClick={handleLogout} className="gap-2">
                  <IconArrowBoxLeft className="size-4" />
                  <span>Log out</span>
                </DropdownMenuItem>
              </DropdownMenuContent>
            </DropdownMenu>
          </SidebarMenuItem>
        </SidebarMenu>
      </SidebarFooter>
    </Sidebar>
    <CreateWorkspaceModal open={createWorkspaceOpen} onOpenChange={setCreateWorkspaceOpen} />
    </>
  )
}
