import { redirect } from 'next/navigation'
import { cookies } from 'next/headers'
import { serverFetch } from '@/lib/api'
import { FormTabsLayout } from '@/components/app/responses/form-tabs-layout'
import { SettingsView } from '@/components/app/responses/settings-view'
import type { Form } from '@/types/database'

interface SettingsPageProps {
  params: Promise<{ id: string }>
}

export default async function SettingsPage({ params }: SettingsPageProps) {
  const { id } = await params
  const cookieStore = await cookies()
  const cookieHeader = cookieStore.toString()

  const meRes = await serverFetch('/api/auth/me', cookieHeader)
  if (!meRes.ok) redirect('/login')

  const formRes = await serverFetch(`/api/forms/${id}`, cookieHeader)
  if (!formRes.ok) redirect('/home')
  const form = await formRes.json() as Form

  return (
    <FormTabsLayout form={form}>
      <SettingsView form={form} />
    </FormTabsLayout>
  )
}
