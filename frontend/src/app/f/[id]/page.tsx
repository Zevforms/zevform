import { Suspense } from 'react'
import { notFound } from 'next/navigation'
import { FormViewer } from '@/components/app/form-viewer'
import { FormClosed } from '@/components/app/form-viewer/form-closed'
import { FormWithPasswordGate } from '@/components/app/form-viewer/form-with-password-gate'
import { checkFormAccess, isPasswordProtected } from '@/lib/form-access'
import { isUUID } from '@/lib/short-id'
import type { Form } from '@/types/database'
import type { Metadata } from 'next'

const siteUrl = 'https://www.zevform.com'
const API_BASE = process.env.NEXT_PUBLIC_API_URL || 'https://api.zevform.com'

interface FormPageProps {
  params: Promise<{ id: string }>
}

async function getForm(id: string) {
  // The Go backend GET /api/forms/{formId} supports public access for published forms
  const res = await fetch(`${API_BASE}/api/forms/${id}`, { cache: 'no-store' })
  if (!res.ok) return null
  return await res.json() as Form
}

export async function generateMetadata({ params }: FormPageProps): Promise<Metadata> {
  const { id } = await params
  const form = await getForm(id)

  if (!form) {
    return { title: 'Form Not Found | Zevform' }
  }

  const title = form.title || 'Untitled Form'
  const description = form.description || `Fill out ${title} on Zevform`
  const ogUrl = `${siteUrl}/api/og?title=${encodeURIComponent(title)}&description=${encodeURIComponent(description)}&type=form`

  return {
    title: `${title} | Zevform`,
    description,
    openGraph: {
      title,
      description,
      url: `${siteUrl}/f/${id}`,
      images: [{ url: ogUrl, width: 1200, height: 630, alt: title }],
    },
    twitter: {
      card: 'summary_large_image',
      title,
      description,
      images: [ogUrl],
    },
    robots: {
      index: false,
      follow: false,
    },
  }
}

export default async function FormPage({ params }: FormPageProps) {
  const { id } = await params
  const formData = await getForm(id)

  if (!formData) {
    notFound()
  }

  const form = formData

  // Get submission count for limit checking (from form data or separate endpoint)
  const submissionCount = (form as Form & { response_count?: number }).response_count || 0

  // Check form access
  const accessStatus = checkFormAccess(form.settings, submissionCount || 0)
  
  if (!accessStatus.isOpen && accessStatus.reason !== 'password_required') {
    return <FormClosed message={accessStatus.message} theme={form.settings.theme} />
  }

  // Check if form requires password
  const requiresPassword = isPasswordProtected(form.settings)

  return (
    <Suspense fallback={<FormLoadingFallback />}>
      {requiresPassword ? (
        <FormWithPasswordGate form={form} />
      ) : (
        <FormViewer form={form} />
      )}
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
