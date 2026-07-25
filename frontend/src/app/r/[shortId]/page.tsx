import { Suspense } from 'react'
import { notFound, redirect } from 'next/navigation'
import { FormViewer } from '@/components/app/form-viewer'
import { FormClosed } from '@/components/app/form-viewer/form-closed'
import { checkFormAccess } from '@/lib/form-access'
import { isUUID } from '@/lib/short-id'
import type { Form } from '@/types/database'

const API_BASE = process.env.NEXT_PUBLIC_API_URL || 'https://api.zevform.com'

interface FormPageProps {
  params: Promise<{ shortId: string }>
}

export default async function ShortFormPage({ params }: FormPageProps) {
  const { shortId } = await params

  // If it's a UUID, redirect to the standard URL
  if (isUUID(shortId)) {
    redirect(`/f/${shortId}`)
  }

  // Look up form by short_id via Go backend
  const res = await fetch(`${API_BASE}/api/forms/${shortId}`, { cache: 'no-store' })
  if (!res.ok) notFound()
  const form = await res.json() as Form

  // Get submission count for limit checking
  const submissionCount = (form as Form & { response_count?: number }).response_count || 0

  // Check form access
  const accessStatus = checkFormAccess(form.settings, submissionCount)
  
  if (!accessStatus.isOpen) {
    return <FormClosed message={accessStatus.message} theme={form.settings.theme} />
  }

  return (
    <Suspense fallback={<FormLoadingFallback />}>
      <FormViewer form={form} />
    </Suspense>
  )
}

function FormLoadingFallback() {
  return (
    <div className="min-h-screen flex items-center justify-center bg-background">
      <div className="animate-pulse flex flex-col items-center gap-4">
        <div className="h-12 w-12 rounded-full bg-default" />
        <div className="h-4 w-32 bg-default rounded" />
      </div>
    </div>
  )
}
