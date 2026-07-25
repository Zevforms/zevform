'use client'

import { useState, useEffect, useMemo } from 'react'
import { IconChart1, IconTrending1, IconFileText, IconCalendar1, IconCircleCheck } from '@central-icons-react/round-outlined-radius-3-stroke-1.5'
import { PageLoader } from '@/components/ui/page-loader'
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select'
import { ResponseTrendsChart } from './response-trends-chart'
import { FormPerformanceChart } from './form-performance-chart'
import { FieldAnalyticsChart } from './field-analytics-chart'
import { apiFetch } from '@/lib/api'

interface Form {
  id: string
  title: string
}

interface AnalyticsData {
  overview: {
    totalForms: number
    publishedForms: number
    totalResponses: number
    avgResponsesPerForm: number
    completionRate: number
  }
  responseTrends: Array<{
    date: string
    fullDate: string
    responses: number
  }>
  formPerformance: Array<{
    id: string
    name: string
    responses: number
    percentage: number
    isPublished: boolean
  }>
  fieldAnalytics: Array<{
    fieldId: string
    fieldLabel: string
    fieldType: string
    totalAnswers: number
    answerBreakdown: Array<{
      value: string
      count: number
      percentage: number
    }>
  }>
}

interface AnalyticsDashboardProps {
  forms: Form[]
}

function MiniSparkline({ data, className }: { data: number[]; className?: string }) {
  if (!data.length) return null
  const max = Math.max(...data, 1)
  const points = data.map((v, i) => {
    const x = (i / Math.max(data.length - 1, 1)) * 60
    const y = 20 - (v / max) * 18
    return `${x},${y}`
  }).join(' ')
  return (
    <svg viewBox="0 0 60 22" fill="none" className={className}>
      <polyline
        points={points}
        stroke="currentColor"
        strokeWidth="1.5"
        strokeLinecap="round"
        strokeLinejoin="round"
        fill="none"
      />
    </svg>
  )
}

export function AnalyticsDashboard({ forms }: AnalyticsDashboardProps) {
  const [selectedForm, setSelectedForm] = useState<string>('all')
  const [timeRange, setTimeRange] = useState<string>('30')
  const [data, setData] = useState<AnalyticsData | null>(null)
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    const fetchAnalytics = async () => {
      setLoading(true)
      try {
        const params = new URLSearchParams()
        if (selectedForm !== 'all') {
          params.set('formId', selectedForm)
        }
        params.set('days', timeRange)

        const response = await apiFetch(`/api/analytics?${params}`)
        if (response.ok) {
          const result = await response.json()
          setData(result)
        }
      } catch (error) {
        console.error('Failed to fetch analytics:', error)
      } finally {
        setLoading(false)
      }
    }

    fetchAnalytics()
  }, [selectedForm, timeRange])

  const sparklineData = useMemo(() => {
    if (!data?.responseTrends) return []
    return data.responseTrends.map(d => d.responses)
  }, [data?.responseTrends])

  const totalResponsesRecent = useMemo(() => {
    if (!data?.responseTrends) return 0
    return data.responseTrends.reduce((sum, d) => sum + d.responses, 0)
  }, [data?.responseTrends])

  if (loading) {
    return <PageLoader />
  }

  return (
    <div className="space-y-6">
      {/* Page Header */}
      <div className="flex flex-col sm:flex-row sm:items-end sm:justify-between gap-4">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight">Analytics</h1>
          <p className="text-[13px] text-muted/70 mt-1">
            Track performance across {forms.length} form{forms.length !== 1 ? 's' : ''}
          </p>
        </div>

        <div className="flex items-center gap-2">
          <Select value={timeRange} onValueChange={setTimeRange}>
            <SelectTrigger className="h-8 w-fit gap-1.5 text-[12px] border-border/60 bg-white dark:bg-surface rounded-lg px-2.5">
              <IconCalendar1 className="w-3.5 h-3.5 text-muted/60" />
              <SelectValue placeholder="Time range" />
            </SelectTrigger>
            <SelectContent position="popper" side="bottom" align="end">
              <SelectItem value="7">Last 7 days</SelectItem>
              <SelectItem value="14">Last 14 days</SelectItem>
              <SelectItem value="30">Last 30 days</SelectItem>
              <SelectItem value="90">Last 90 days</SelectItem>
            </SelectContent>
          </Select>

          <Select value={selectedForm} onValueChange={setSelectedForm}>
            <SelectTrigger className="h-8 w-fit gap-1.5 text-[12px] border-border/60 bg-white dark:bg-surface rounded-lg px-2.5">
              <IconFileText className="w-3.5 h-3.5 text-muted/60" />
              <SelectValue placeholder="All Forms" />
            </SelectTrigger>
            <SelectContent position="popper" side="bottom" align="end">
              <SelectItem value="all">All Forms</SelectItem>
              {forms.map((form) => (
                <SelectItem key={form.id} value={form.id}>
                  {form.title.length > 25 ? form.title.substring(0, 25) + '...' : form.title}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>
      </div>

      {data && data.overview.totalForms > 0 ? (
        <>
          {/* Stats Grid */}
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
            {/* Total Forms */}
            <div className="border border-border/40 rounded-2xl bg-white dark:bg-surface p-4 flex flex-col justify-between min-h-26">
              <div className="flex items-center justify-between">
                <span className="text-[11px] font-medium text-muted/70 uppercase tracking-wider">
                  Forms
                </span>
                <IconFileText className="w-3.5 h-3.5 text-muted/40" />
              </div>
              <div>
                <p className="text-[28px] font-semibold tracking-tight tabular-nums leading-none">
                  {data.overview.totalForms}
                </p>
                <p className="text-[11px] text-muted/60 mt-1.5">
                  {data.overview.publishedForms} published
                </p>
              </div>
            </div>

            {/* Total Responses */}
            <div className="border border-border/40 rounded-2xl bg-white dark:bg-surface p-4 flex flex-col justify-between min-h-26">
              <div className="flex items-center justify-between">
                <span className="text-[11px] font-medium text-muted/70 uppercase tracking-wider">
                  Responses
                </span>
                <MiniSparkline data={sparklineData} className="w-12 h-5 text-chart-1" />
              </div>
              <div>
                <p className="text-[28px] font-semibold tracking-tight tabular-nums leading-none">
                  {data.overview.totalResponses.toLocaleString()}
                </p>
                <p className="text-[11px] text-muted/60 mt-1.5">
                  {totalResponsesRecent} in last {timeRange}d
                </p>
              </div>
            </div>

            {/* Avg per Form */}
            <div className="border border-border/40 rounded-2xl bg-white dark:bg-surface p-4 flex flex-col justify-between min-h-26">
              <div className="flex items-center justify-between">
                <span className="text-[11px] font-medium text-muted/70 uppercase tracking-wider">
                  Avg / Form
                </span>
                <IconTrending1 className="w-3.5 h-3.5 text-muted/40" />
              </div>
              <div>
                <p className="text-[28px] font-semibold tracking-tight tabular-nums leading-none">
                  {data.overview.avgResponsesPerForm}
                </p>
                <p className="text-[11px] text-muted/60 mt-1.5">
                  responses per form
                </p>
              </div>
            </div>

            {/* Completion Rate */}
            <div className="border border-border/40 rounded-2xl bg-white dark:bg-surface p-4 flex flex-col justify-between min-h-26">
              <div className="flex items-center justify-between">
                <span className="text-[11px] font-medium text-muted/70 uppercase tracking-wider">
                  Completion
                </span>
                <IconCircleCheck className="w-3.5 h-3.5 text-muted/40" />
              </div>
              <div>
                <p className="text-[28px] font-semibold tracking-tight tabular-nums leading-none">
                  {data.overview.completionRate}%
                </p>
                <div className="mt-2 h-1 bg-default rounded-full overflow-hidden">
                  <div
                    className="h-full bg-chart-1 rounded-full transition-all duration-500"
                    style={{ width: `${data.overview.completionRate}%` }}
                  />
                </div>
              </div>
            </div>
          </div>

          {/* Response Trends */}
          <div className="border border-border/40 rounded-2xl bg-white dark:bg-surface overflow-hidden">
            <div className="px-5 pt-5 pb-4">
              <div className="flex items-center justify-between">
                <div>
                  <h2 className="font-semibold text-[14px] tracking-tight">Response Trends</h2>
                  <p className="text-[12px] text-muted/60 mt-0.5">
                    Responses over the last {timeRange} days
                  </p>
                </div>
                <div className="text-right">
                  <p className="text-lg font-semibold tabular-nums">{totalResponsesRecent}</p>
                  <p className="text-[11px] text-muted/60">total responses</p>
                </div>
              </div>
            </div>
            <div className="px-2 pb-4">
              <ResponseTrendsChart data={data.responseTrends} />
            </div>
          </div>

          {/* Form Performance + Response Distribution */}
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
            <div className="border border-border/40 rounded-2xl bg-white dark:bg-surface overflow-hidden">
              <div className="px-5 pt-5 pb-4">
                <h2 className="font-semibold text-[14px] tracking-tight">Form Performance</h2>
                <p className="text-[12px] text-muted/60 mt-0.5">
                  Responses by form
                </p>
              </div>
              <div className="px-2 pb-4">
                <FormPerformanceChart data={data.formPerformance} />
              </div>
            </div>

            {/* Response Distribution */}
            <div className="border border-border/40 rounded-2xl bg-white dark:bg-surface overflow-hidden">
              <div className="px-5 pt-5 pb-4">
                <h2 className="font-semibold text-[14px] tracking-tight">Response Distribution</h2>
                <p className="text-[12px] text-muted/60 mt-0.5">
                  Breakdown by form
                </p>
              </div>
              <div className="px-5 pb-5 space-y-3.5">
                {data.formPerformance.slice(0, 6).map((form, idx) => (
                  <div key={form.id} className="group">
                    <div className="flex items-center justify-between mb-1.5">
                      <div className="flex items-center gap-2 min-w-0">
                        <span className="text-[11px] text-muted/50 font-mono tabular-nums w-4 shrink-0">
                          {idx + 1}
                        </span>
                        <span className="font-medium text-[13px] truncate">
                          {form.name}
                        </span>
                      </div>
                      <div className="flex items-center gap-1.5 shrink-0 ml-3">
                        <span className="text-[13px] font-medium tabular-nums">
                          {form.responses}
                        </span>
                        <span className="text-[11px] text-muted/50 tabular-nums">
                          {form.percentage}%
                        </span>
                      </div>
                    </div>
                    <div className="h-1 bg-default/80 rounded-full overflow-hidden">
                      <div
                        className="h-full rounded-full transition-all duration-500"
                        style={{
                          width: `${Math.max(form.percentage, 2)}%`,
                          backgroundColor: `var(--color-chart-${(idx % 5) + 1})`,
                        }}
                      />
                    </div>
                  </div>
                ))}
                {data.formPerformance.length === 0 && (
                  <div className="flex flex-col items-center justify-center py-12 text-center">
                    <IconChart1 className="w-5 h-5 text-muted/30 mb-2" />
                    <p className="text-[13px] text-muted/60">No response data yet</p>
                  </div>
                )}
              </div>
            </div>
          </div>

          {/* Field Analytics (only when specific form is selected) */}
          {selectedForm !== 'all' && data.fieldAnalytics.length > 0 && (
            <div className="border border-border/40 rounded-2xl bg-white dark:bg-surface overflow-hidden">
              <div className="px-5 pt-5 pb-4">
                <h2 className="font-semibold text-[14px] tracking-tight">Field Analytics</h2>
                <p className="text-[12px] text-muted/60 mt-0.5">
                  Response breakdown by field
                </p>
              </div>
              <div className="px-5 pb-5 grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                {data.fieldAnalytics.map((field) => (
                  <FieldAnalyticsChart key={field.fieldId} field={field} />
                ))}
              </div>
            </div>
          )}
        </>
      ) : (
        <div className="flex flex-col items-center justify-center py-24">
          <div className="w-12 h-12 rounded-2xl bg-default/50 flex items-center justify-center mb-4">
            <IconChart1 className="w-5 h-5 text-muted/40" strokeWidth={1.5} />
          </div>
          <p className="font-semibold text-[15px] tracking-tight mb-1">No analytics yet</p>
          <p className="text-muted/60 text-[13px] max-w-xs mx-auto text-center">
            Create and publish forms to start collecting data. Analytics will appear here once you receive responses.
          </p>
        </div>
      )}
    </div>
  )
}
