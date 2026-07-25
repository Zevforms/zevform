import { redirect } from 'next/navigation'
import { cookies } from 'next/headers'
import { serverFetch } from '@/lib/api'
import { DashboardHome } from '@/components/app/dashboard/dashboard-home'

export default async function DashboardPage() {
  const cookieStore = await cookies()
  const cookieHeader = cookieStore.toString()
  
  const res = await serverFetch('/api/auth/me', cookieHeader)
  if (!res.ok) redirect('/login')

  return <DashboardHome />
}
