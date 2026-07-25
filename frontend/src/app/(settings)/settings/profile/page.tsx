import { redirect } from 'next/navigation'
import { cookies } from 'next/headers'
import { serverFetch } from '@/lib/api'
import { ProfileSettings } from '@/components/app/settings/profile-settings'

export default async function ProfilePage() {
  const cookieStore = await cookies()
  const cookieHeader = cookieStore.toString()

  const userRes = await serverFetch('/api/auth/me', cookieHeader)
  if (!userRes.ok) redirect('/login')
  const user = await userRes.json()

  return <ProfileSettings user={user} />
}
