import { redirect } from 'next/navigation'
import { cookies } from 'next/headers'
import { serverFetch } from '@/lib/api'
import { FormTabsLayout } from '@/components/app/responses/form-tabs-layout'
import { IntegrationsView } from '@/components/app/responses/integrations-view'
import type { Form } from '@/types/database'

interface IntegrationsPageProps {
  params: Promise<{ id: string }>
}

export default async function IntegrationsPage({ params }: IntegrationsPageProps) {
  const { id } = await params
  const cookieStore = await cookies()
  const cookieHeader = cookieStore.toString()

  const userRes = await serverFetch('/api/auth/me', cookieHeader)
  if (!userRes.ok) redirect('/login')

  const formRes = await serverFetch(`/api/forms/${id}`, cookieHeader)
  if (!formRes.ok) redirect('/home')
  const formData = await formRes.json()

  const form = formData as Form

  return (
    <FormTabsLayout form={form}>
      <IntegrationsView form={form} />
    </FormTabsLayout>
  )
}
