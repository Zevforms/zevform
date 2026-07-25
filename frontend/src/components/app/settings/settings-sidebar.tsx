'use client'

import Link from 'next/link'
import { usePathname } from 'next/navigation'
import { IconArrowLeft, IconSettingsGear1, IconPeopleCircle, IconBell2, IconCreditCard1, IconPeople, IconPlugin1, IconSparkle } from '@central-icons-react/round-outlined-radius-3-stroke-1.5'
import { Badge } from '@/components/ui/badge'

import {
  Sidebar,
  SidebarContent,
  SidebarGroup,
  SidebarGroupContent,
  SidebarGroupLabel,
  SidebarHeader,
  SidebarMenu,
  SidebarMenuButton,
  SidebarMenuItem,
} from '@/components/ui/sidebar'

interface NavItem {
  title: string
  href: string
  icon: React.ComponentType<{ size?: number }>
  badge?: string
}

const accountNav: NavItem[] = [
  { title: 'Profile', href: '/settings/profile', icon: IconPeopleCircle },
  { title: 'Notifications', href: '/settings/notifications', icon: IconBell2 },
]

const workspaceNav: NavItem[] = [
  { title: 'General', href: '/settings', icon: IconSettingsGear1 },
  { title: 'Members', href: '/settings/members', icon: IconPeople },
  { title: 'Billing', href: '/settings/billing', icon: IconCreditCard1 },
  { title: 'Credits', href: '/settings/credits', icon: IconSparkle },
  { title: 'Integrations', href: '/settings/integrations', icon: IconPlugin1, badge: 'Soon' },
]

function NavGroup({ label, items }: { label: string; items: NavItem[] }) {
  const pathname = usePathname()
  return (
    <SidebarGroup>
      <SidebarGroupLabel>{label}</SidebarGroupLabel>
      <SidebarGroupContent>
        <SidebarMenu>
          {items.map((item) => (
            <SidebarMenuItem key={item.title}>
              <SidebarMenuButton
                asChild
                isActive={pathname === item.href}
                tooltip={item.title}
                disabled={'badge' in item && !!item.badge}
              >
                <Link href={'badge' in item && item.badge ? '#' : item.href}>
                  <item.icon />
                  <span>{item.title}</span>
                  {'badge' in item && item.badge && (
                    <Badge variant="secondary" className="ml-auto text-[10px] px-1.5 py-0 h-4 font-normal text-muted">
                      {item.badge}
                    </Badge>
                  )}
                </Link>
              </SidebarMenuButton>
            </SidebarMenuItem>
          ))}
        </SidebarMenu>
      </SidebarGroupContent>
    </SidebarGroup>
  )
}

export function SettingsSidebar() {
  return (
    <Sidebar>
      <SidebarHeader>
        <SidebarMenu>
          <SidebarMenuItem>
            <SidebarMenuButton asChild size="lg">
              <Link href="/home">
                <div className="flex size-8 items-center justify-center rounded-lg border">
                  <IconArrowLeft size={16} />
                </div>
                <div className="grid flex-1 text-left text-sm leading-tight">
                  <span className="truncate font-semibold">Back to app</span>
                </div>
              </Link>
            </SidebarMenuButton>
          </SidebarMenuItem>
        </SidebarMenu>
      </SidebarHeader>

      <SidebarContent>
        <NavGroup label="Account" items={accountNav} />
        <NavGroup label="Workspace" items={workspaceNav} />
      </SidebarContent>
    </Sidebar>
  )
}
