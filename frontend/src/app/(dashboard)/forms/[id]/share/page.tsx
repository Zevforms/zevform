import { redirect } from 'next/navigation'
import { cookies } from 'next/headers'
import { serverFetch } from '@/lib/api'
import { FormTabsLayout } from '@/components/app/responses/form-tabs-layout'
import { ShareView } from '@/components/app/responses/share-view'
import type { Form } from '@/types/database'

interface SharePageProps {
  params: Promise<{ id: string }>
}

export default async function SharePage({ params }: SharePageProps) {
  const { id } = await params
  const cookieStore = await cookies()
  const cookieHeader = cookieStore.toString()

  const meRes = await serverFetch('/api/auth/me', cookieHeader)
  if (!meRes.ok) redirect('/login')

  const formRes = await serverFetch(`/api/forms/${id}`, cookieHeader)
  if (!formRes.ok) redirect('/home')
  const form = await formRes.json() as Form

  const baseUrl = process.env.NEXT_PUBLIC_APP_URL || 'https://zevform.com'
  const formUrl = `${baseUrl}/f/${form.short_id || form.id}`

  return (
    <FormTabsLayout form={form}>
      <ShareView form={form} formUrl={formUrl} />
    </FormTabsLayout>
  )
}
