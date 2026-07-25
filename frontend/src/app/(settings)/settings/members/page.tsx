import { redirect } from 'next/navigation'
import { cookies } from 'next/headers'
import { serverFetch } from '@/lib/api'
import { MembersList } from '@/components/app/members/members-list'

export default async function SettingsMembersPage() {
  const cookieStore = await cookies()
  const cookieHeader = cookieStore.toString()

  const res = await serverFetch('/api/auth/me', cookieHeader)
  if (!res.ok) redirect('/login')

  return (
    <div className="max-w-175 mx-auto">
      <MembersList />
    </div>
  )
}
