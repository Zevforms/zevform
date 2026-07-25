import { redirect } from 'next/navigation'
import { cookies } from 'next/headers'
import { serverFetch } from '@/lib/api'
import { FormBuilder } from '@/components/app/form-builder'
import type { Form } from '@/types/database'

interface PencilSimpleFormPageProps {
  params: Promise<{ id: string }>
}

export default async function PencilSimpleFormPage({ params }: PencilSimpleFormPageProps) {
  const { id } = await params
  const cookieStore = await cookies()
  const cookieHeader = cookieStore.toString()

  const meRes = await serverFetch('/api/auth/me', cookieHeader)
  if (!meRes.ok) redirect('/login')

  const formRes = await serverFetch(`/api/forms/${id}`, cookieHeader)
  if (!formRes.ok) redirect('/home')
  const form = await formRes.json() as Form

  return <FormBuilder form={form} />
}
