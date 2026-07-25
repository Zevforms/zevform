'use client'

import { Suspense, useEffect, useState } from 'react'
import { useRouter } from 'next/navigation'
import { apiFetch } from '@/lib/api'
import { FormViewer } from '@/components/app/form-viewer'
import { Button } from '@/components/ui/button'
import { IconArrowLeft, IconPencil, IconEyeOpen } from '@central-icons-react/round-outlined-radius-3-stroke-1.5'
import Link from 'next/link'
import type { Form } from '@/types/database'
import { use } from 'react'

interface PreviewPageProps {
  params: Promise<{ id: string }>
}

export default function PreviewPage({ params }: PreviewPageProps) {
  const { id } = use(params)
  const router = useRouter()
  const [form, setForm] = useState<Form | null>(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)

  useEffect(() => {
    async function loadForm() {
      try {
        const res = await apiFetch(`/api/forms/${id}`)
        if (!res.ok) {
          if (res.status === 401) {
            router.push('/login')
            return
          }
          throw new Error('Form not found')
        }
        const formData = await res.json()
        setForm(formData as Form)
      } catch {
        setError('Form not found or you do not have access to preview it.')
      } finally {
        setLoading(false)
      }
    }

    loadForm()
  }, [id, router])

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-background">
        <div className="animate-pulse text-muted">Loading preview...</div>
      </div>
    )
  }

  if (error || !form) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-background">
        <div className="text-center space-y-4">
          <p className="text-muted">{error || 'Form not found'}</p>
          <Link href="/forms">
            <Button variant="outline">
              <IconArrowLeft className="h-4 w-4 mr-2" />
              Back to Dashboard
            </Button>
          </Link>
        </div>
      </div>
    )
  }

  return (
    <div className="min-h-screen flex flex-col">
      {/* Preview Banner */}
      <div className="bg-black text-white px-4 py-2 flex items-center justify-between">
        <div className="flex items-center gap-2">
          <IconEyeOpen className="h-4 w-4" />
          <span className="text-sm font-medium">
            Preview Mode {!form.is_published && '— This form is not published yet'}
          </span>
        </div>
        <div className="flex items-center gap-2">
          <Link href={`/forms/${id}/edit`}>
            <Button size="sm" variant="outline" className="bg-white/10 border-white/20 text-white hover:bg-white/20 hover:text-white">
              Edit Form
            </Button>
          </Link>
          <Link href="/forms">
            <Button size="sm" variant="outline" className="bg-white/10 border-white/20 text-white hover:bg-white/20 hover:text-white">
              Dashboard
            </Button>
          </Link>
        </div>
      </div>

      {/* Form Preview */}
      <div className="flex-1">
        <Suspense fallback={<div className="min-h-screen flex items-center justify-center"><div className="animate-pulse text-muted">Loading...</div></div>}>
          <FormViewer form={form} isPreview />
        </Suspense>
      </div>
    </div>
  )
}
