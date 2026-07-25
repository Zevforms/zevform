'use client'

import { useEffect, useState } from 'react'
import { useWorkspace } from '@/store/workspace'
import { apiFetch } from '@/lib/api'
import { FormsList } from '@/components/app/forms/forms-list'
import { EmptyState } from '@/components/app/forms/empty-state'
import { PageLoader } from '@/components/ui/page-loader'
import type { Form } from '@/types/database'

export default function DashboardPage() {
  const { activeWorkspace, isLoading: wsLoading } = useWorkspace()
  const [forms, setForms] = useState<Form[]>([])
  const [responseCountMap, setResponseCountMap] = useState<Record<string, number>>({})
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    if (wsLoading || !activeWorkspace) return

    const fetchForms = async () => {
      setLoading(true)
      try {
        const res = await apiFetch(`/api/forms?workspace_id=${activeWorkspace.id}`)
        if (res.ok) {
          const data = await res.json()
          const formsList = Array.isArray(data) ? data : data.forms || []
          setForms(formsList)
          const countMap = formsList.reduce((acc: Record<string, number>, f: Form & { response_count?: number }) => {
            acc[f.id] = f.response_count || 0
            return acc
          }, {} as Record<string, number>)
          setResponseCountMap(countMap)
        }
      } catch (error) {
        console.error('Failed to fetch forms:', error)
      } finally {
        setLoading(false)
      }
    }
    fetchForms()
  }, [activeWorkspace, wsLoading])

  if (wsLoading || loading) return <PageLoader />

  return (
    <div className="overflow-auto h-full">
      <div className="space-y-5">
        {forms.length > 0 ? (
          <FormsList forms={forms} responseCountMap={responseCountMap} />
        ) : (
          <EmptyState />
        )}
      </div>
    </div>
  )
}
