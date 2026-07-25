'use client'

import { useState, useEffect, useMemo } from 'react'
import { Button } from '@/components/ui/button'
import { Card, Chip } from '@heroui/react'
import { IconLineChart1, IconChevronBottom, IconShareOs, IconLoader, IconTelevision, IconPhone, IconTablet, IconGlobe, IconTrending1, IconMinusLarge, IconSparkle } from '@central-icons-react/round-outlined-radius-3-stroke-1.5'
import { cn } from '@/lib/utils'
import type { Form, Response } from '@/types/database'
import { AIInsightsPanel } from '@/components/app/ai-insights-panel'
import { apiFetch } from '@/lib/api'

interface InsightsViewProps {
  form: Form
  responses: Response[]
}

interface AnalyticsData {
  overview: {
    totalViews: number
    uniqueVisitors: number
    totalStarts: number
    startRate: number
    totalCompletions: number
    completionRate: number
    avgTimeSpent: number | null
  }
  devices: Record<string, number>
  trends: Array<{
    date: string
    views: number
    submissions: number
  }>
  dropOffAnalysis: Array<{
    questionId: string
    questionTitle: string
    questionNumber: number
    dropOffs: number
    answered: number
    answerRate: number
  }>
  topReferrers: Array<{
    domain: string
    count: number
  }>
}

type TimeFilter = '24h' | '7d' | '30d' | 'all'
type InsightTab = 'visits' | 'dropoff' | 'ai'

const TIME_FILTER_DAYS: Record<TimeFilter, number> = {
  '24h': 1,
  '7d': 7,
  '30d': 30,
  'all': 365,
}

export function InsightsView({ form, responses }: InsightsViewProps) {
  const [activeTab, setActiveTab] = useState<InsightTab>('visits')
  const [timeFilter, setTimeFilter] = useState<TimeFilter>('30d')
  const [showTimeDropdown, setShowTimeDropdown] = useState(false)
  const [analytics, setAnalytics] = useState<AnalyticsData | null>(null)
  const [loading, setLoading] = useState(true)
  const [, setError] = useState<string | null>(null)

  // Fetch analytics data
  useEffect(() => {
    const fetchAnalytics = async () => {
      setLoading(true)
      setError(null)
      try {
        const days = TIME_FILTER_DAYS[timeFilter]
        const response = await apiFetch(`/api/forms/${form.id}/analytics?days=${days}`)
        
        if (response.ok) {
          const data = await response.json()
          setAnalytics(data)
        } else {
          // If analytics table doesn't exist yet, use response-based fallback
          setAnalytics(null)
        }
      } catch (err) {
        console.error('Failed to fetch analytics:', err)
        setError('Failed to load analytics')
      } finally {
        setLoading(false)
      }
    }

    fetchAnalytics()
  }, [form.id, timeFilter])

  // Fallback stats from responses if analytics not available
  const fallbackStats = {
    totalViews: responses.length,
    uniqueVisitors: new Set(responses.map(r => r.metadata?.ip || r.id)).size,
    totalCompletions: responses.length,
    completionRate: 100,
    avgTimeSpent: null,
  }

  const stats = analytics?.overview || fallbackStats

  const formatDuration = (seconds: number | null) => {
    if (seconds === null) return '—'
    if (seconds < 60) return `${seconds}s`
    const mins = Math.floor(seconds / 60)
    const secs = seconds % 60
    return `${mins}m ${secs}s`
  }

  const timeFilterLabels: Record<TimeFilter, string> = {
    '24h': 'Last 24 hours',
    '7d': 'Last 7 days',
    '30d': 'Last 30 days',
    'all': 'All time',
  }

  const hasData = responses.length > 0 || (analytics?.overview?.totalViews || 0) > 0

  // Device icon helper
  const getDeviceIcon = (device: string) => {
    switch (device) {
      case 'mobile': return <IconPhone className="w-4 h-4" />
      case 'tablet': return <IconTablet className="w-4 h-4" />
      default: return <IconTelevision className="w-4 h-4" />
    }
  }

  // Calculate device percentages
  const deviceTotal = Object.values(analytics?.devices || {}).reduce((a, b) => a + b, 0)
  const deviceBreakdown = Object.entries(analytics?.devices || {}).map(([device, count]) => ({
    device,
    count,
    percentage: deviceTotal > 0 ? Math.round((count / deviceTotal) * 100) : 0,
  }))

  // NPS score (when the form has an NPS question with answers)
  const npsData = useMemo(() => {
    const npsQuestion = form.questions.find((q) => q.type === 'nps')
    if (!npsQuestion) return null
    const scores = responses
      .map((r) => Number(r.answers?.[npsQuestion.id]))
      .filter((n) => Number.isFinite(n) && n >= 0 && n <= 10)
    if (scores.length === 0) return null
    const total = scores.length
    const promoters = scores.filter((s) => s >= 9).length
    const passives = scores.filter((s) => s >= 7 && s <= 8).length
    const detractors = scores.filter((s) => s <= 6).length
    const score = Math.round((promoters / total) * 100) - Math.round((detractors / total) * 100)
    return { question: npsQuestion.title, total, promoters, passives, detractors, score }
  }, [form.questions, responses])

  return (
    <div className="space-y-5">
      {/* Sub-tabs and time filter */}
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-1">
          <button
            onClick={() => setActiveTab('visits')}
            className={cn(
              "px-3 py-1.5 text-[13px] font-medium rounded-lg transition-colors",
              activeTab === 'visits'
                ? "bg-foreground text-background"
                : "text-muted/70 hover:text-foreground hover:bg-default"
            )}
          >
            Overview
          </button>
          <button
            onClick={() => setActiveTab('dropoff')}
            className={cn(
              "px-3 py-1.5 text-[13px] font-medium rounded-lg transition-colors",
              activeTab === 'dropoff'
                ? "bg-foreground text-background"
                : "text-muted/70 hover:text-foreground hover:bg-default"
            )}
          >
            Drop-off
          </button>
          <button
            onClick={() => setActiveTab('ai')}
            className={cn(
              "px-3 py-1.5 text-[13px] font-medium rounded-lg transition-colors flex items-center gap-1.5",
              activeTab === 'ai'
                ? "bg-foreground text-background"
                : "text-muted/70 hover:text-foreground hover:bg-default"
            )}
          >
            <IconSparkle className="h-3.5 w-3.5" />
            AI Insights
          </button>
        </div>

        <div className="relative">
          <button
            onClick={() => setShowTimeDropdown(!showTimeDropdown)}
            className="flex items-center gap-1.5 text-[12px] text-muted hover:text-foreground"
          >
            {timeFilterLabels[timeFilter]}
            <IconChevronBottom className="h-3.5 w-3.5" />
          </button>
          
          {showTimeDropdown && (
            <>
              <div 
                className="fixed inset-0 z-10" 
                onClick={() => setShowTimeDropdown(false)} 
              />
              <div className="absolute right-0 top-full mt-1.5 border border-border/40 rounded-2xl overflow-hidden bg-overlay shadow-lg py-1 z-20 min-w-36">
                {(Object.keys(timeFilterLabels) as TimeFilter[]).map((key) => (
                  <button
                    key={key}
                    onClick={() => {
                      setTimeFilter(key)
                      setShowTimeDropdown(false)
                    }}
                    className={cn(
                      "w-full px-3 py-1.5 text-[12px] text-left hover:bg-default transition-colors",
                      timeFilter === key && "bg-default font-medium"
                    )}
                  >
                    {timeFilterLabels[key]}
                  </button>
                ))}
              </div>
            </>
          )}
        </div>
      </div>

      {loading ? (
        <div className="flex items-center justify-center py-20">
          <IconLoader className="w-5 h-5 animate-spin text-muted/50" />
        </div>
      ) : activeTab === 'visits' ? (
        <>
          {/* Stats cards */}
          <div className="grid grid-cols-2 md:grid-cols-5 gap-3">
            <div className="border border-border/40 rounded-2xl p-3.5 bg-white dark:bg-surface">
              <div className="text-[11px] text-muted/60 mb-0.5">Views</div>
              <div className="text-xl font-semibold">{stats.totalViews}</div>
            </div>
            <div className="border border-border/40 rounded-2xl p-3.5 bg-white dark:bg-surface">
              <div className="text-[11px] text-muted/60 mb-0.5">Unique visitors</div>
              <div className="text-xl font-semibold">{stats.uniqueVisitors}</div>
            </div>
            <div className="border border-border/40 rounded-2xl p-3.5 bg-white dark:bg-surface">
              <div className="text-[11px] text-muted/60 mb-0.5">Submissions</div>
              <div className="text-xl font-semibold">{stats.totalCompletions}</div>
            </div>
            <div className="border border-border/40 rounded-2xl p-3.5 bg-white dark:bg-surface">
              <div className="text-[11px] text-muted/60 mb-0.5">Completion rate</div>
              <div className="text-xl font-semibold flex items-center gap-1.5">
                {stats.completionRate}%
                {stats.completionRate > 50 ? (
                  <IconTrending1 className="w-4 h-4 text-green-500" />
                ) : stats.completionRate > 0 ? (
                  <IconMinusLarge className="w-4 h-4 text-yellow-500" />
                ) : null}
              </div>
            </div>
            <div className="border border-border/40 rounded-2xl p-3.5 bg-white dark:bg-surface">
              <div className="text-[11px] text-muted/60 mb-0.5">Avg. duration</div>
              <div className="text-xl font-semibold">{formatDuration(stats.avgTimeSpent)}</div>
            </div>
          </div>

          {/* NPS Score */}
          {npsData && (
            <Card className="rounded-2xl p-5">
              <div className="flex flex-col sm:flex-row sm:items-center gap-5">
                <div className="shrink-0">
                  <div className="flex items-center gap-2 mb-1">
                    <h3 className="text-[13px] font-semibold">NPS Score</h3>
                    <Chip size="sm" color={npsData.score >= 30 ? 'success' : npsData.score >= 0 ? 'warning' : 'danger'}>
                      {npsData.score >= 30 ? 'Great' : npsData.score >= 0 ? 'Good' : 'Needs work'}
                    </Chip>
                  </div>
                  <div className="text-4xl font-semibold tabular-nums">
                    {npsData.score > 0 ? `+${npsData.score}` : npsData.score}
                  </div>
                  <p className="text-[11px] text-muted mt-1">
                    {npsData.total} response{npsData.total !== 1 ? 's' : ''}
                  </p>
                </div>

                <div className="flex-1 min-w-0">
                  {/* Segmented distribution bar */}
                  <div className="flex h-2.5 rounded-full overflow-hidden mb-3">
                    <div className="bg-danger" style={{ width: `${(npsData.detractors / npsData.total) * 100}%` }} />
                    <div className="bg-warning" style={{ width: `${(npsData.passives / npsData.total) * 100}%` }} />
                    <div className="bg-success" style={{ width: `${(npsData.promoters / npsData.total) * 100}%` }} />
                  </div>
                  <div className="flex flex-wrap items-center gap-x-5 gap-y-1.5">
                    <div className="flex items-center gap-1.5">
                      <span className="h-2 w-2 rounded-full bg-success" />
                      <span className="text-[12px] text-muted">Promoters (9–10)</span>
                      <span className="text-[12px] font-semibold tabular-nums">{npsData.promoters}</span>
                    </div>
                    <div className="flex items-center gap-1.5">
                      <span className="h-2 w-2 rounded-full bg-warning" />
                      <span className="text-[12px] text-muted">Passives (7–8)</span>
                      <span className="text-[12px] font-semibold tabular-nums">{npsData.passives}</span>
                    </div>
                    <div className="flex items-center gap-1.5">
                      <span className="h-2 w-2 rounded-full bg-danger" />
                      <span className="text-[12px] text-muted">Detractors (0–6)</span>
                      <span className="text-[12px] font-semibold tabular-nums">{npsData.detractors}</span>
                    </div>
                  </div>
                  <p className="text-[11px] text-muted/70 mt-2.5 truncate">“{npsData.question}”</p>
                </div>
              </div>
            </Card>
          )}

          {/* Charts and additional data */}
          {!hasData ? (
            <div className="flex flex-col items-center justify-center py-24">
              <div className="w-12 h-12 rounded-2xl bg-default/50 flex items-center justify-center mb-4">
                <IconLineChart1 className="w-5 h-5 text-muted/40" />
              </div>
              <p className="font-semibold text-[15px] tracking-tight mb-1">
                Waiting for respondents
              </p>
              <p className="text-muted/60 text-[13px] text-center mb-5">
                Insights will appear once your form receives submissions.
              </p>
              <Button size="sm" className="h-8 text-[13px] rounded-lg">
                <IconShareOs className="h-3.5 w-3.5 mr-1.5" />
                Share your form
              </Button>
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
              {/* Response Trends Mini-Chart */}
              <div className="border border-border/40 rounded-2xl p-4 bg-white dark:bg-surface">
                <h3 className="text-[13px] font-semibold mb-3">Response Trends</h3>
                {analytics?.trends && analytics.trends.length > 0 ? (
                  <div className="h-40 flex items-end gap-1">
                    {analytics.trends.slice(-14).map((day, idx) => {
                      const maxSubmissions = Math.max(...analytics.trends.map(t => t.submissions), 1)
                      const height = (day.submissions / maxSubmissions) * 100
                      return (
                        <div
                          key={idx}
                          className="flex-1 bg-accent/20 hover:bg-accent/40 transition-colors rounded-t cursor-pointer group relative"
                          style={{ height: `${Math.max(height, 4)}%` }}
                          title={`${day.date}: ${day.submissions} submissions`}
                        >
                          <div className="absolute -top-8 left-1/2 -translate-x-1/2 bg-foreground text-background text-xs px-2 py-1 rounded opacity-0 group-hover:opacity-100 transition-opacity whitespace-nowrap">
                            {day.submissions}
                          </div>
                        </div>
                      )
                    })}
                  </div>
                ) : (
                  <div className="h-40 flex items-center justify-center text-muted">
                    No trend data available
                  </div>
                )}
                <div className="flex justify-between mt-2 text-xs text-muted">
                  <span>{analytics?.trends?.[analytics.trends.length - 14]?.date || ''}</span>
                  <span>{analytics?.trends?.[analytics.trends.length - 1]?.date || ''}</span>
                </div>
              </div>

              {/* Device Breakdown */}
              <div className="border border-border/40 rounded-2xl p-4 bg-white dark:bg-surface">
                <h3 className="text-[13px] font-semibold mb-3">Devices</h3>
                {deviceBreakdown.length > 0 ? (
                  <div className="space-y-3">
                    {deviceBreakdown.map(({ device, count, percentage }) => (
                      <div key={device} className="flex items-center gap-3">
                        <div className="w-8 h-8 rounded-full bg-default flex items-center justify-center">
                          {getDeviceIcon(device)}
                        </div>
                        <div className="flex-1">
                          <div className="flex justify-between text-sm mb-1">
                            <span className="capitalize">{device}</span>
                            <span className="text-muted">{count}</span>
                          </div>
                          <div className="w-full h-2 bg-default rounded-full overflow-hidden">
                            <div 
                              className="h-full bg-accent rounded-full transition-all"
                              style={{ width: `${percentage}%` }}
                            />
                          </div>
                        </div>
                        <span className="text-sm font-medium w-12 text-right">{percentage}%</span>
                      </div>
                    ))}
                  </div>
                ) : (
                  <div className="h-32 flex items-center justify-center text-muted">
                    No device data available
                  </div>
                )}
              </div>

              {/* Top Referrers */}
              <div className="border border-border/40 rounded-2xl p-4 bg-white dark:bg-surface">
                <h3 className="text-[13px] font-semibold mb-3">Top Sources</h3>
                {analytics?.topReferrers && analytics.topReferrers.length > 0 ? (
                  <div className="space-y-2">
                    {analytics.topReferrers.map(({ domain, count }, idx) => (
                      <div key={domain} className="flex items-center gap-3">
                        <div className="w-6 h-6 rounded-full bg-default flex items-center justify-center text-xs font-medium">
                          {idx + 1}
                        </div>
                        <IconGlobe className="w-4 h-4 text-muted" />
                        <span className="flex-1 text-sm truncate">{domain}</span>
                        <span className="text-sm text-muted">{count}</span>
                      </div>
                    ))}
                  </div>
                ) : (
                  <div className="h-32 flex items-center justify-center text-muted">
                    No referrer data available
                  </div>
                )}
              </div>

              {/* Quick Stats */}
              <div className="border border-border/40 rounded-2xl p-4 bg-white dark:bg-surface">
                <h3 className="text-[13px] font-semibold mb-3">Conversion Funnel</h3>
                <div className="space-y-4">
                  <div>
                    <div className="flex justify-between text-sm mb-1">
                      <span>Viewed form</span>
                      <span>{stats.totalViews}</span>
                    </div>
                    <div className="w-full h-3 bg-accent/80 rounded" />
                  </div>
                  <div>
                    <div className="flex justify-between text-sm mb-1">
                      <span>Started filling</span>
                      <span>{analytics?.overview?.totalStarts || Math.round(stats.totalViews * 0.7)}</span>
                    </div>
                    <div 
                      className="h-3 bg-accent/60 rounded" 
                      style={{ width: `${analytics?.overview?.startRate || 70}%` }}
                    />
                  </div>
                  <div>
                    <div className="flex justify-between text-sm mb-1">
                      <span>Completed</span>
                      <span>{stats.totalCompletions}</span>
                    </div>
                    <div 
                      className="h-3 bg-accent rounded" 
                      style={{ width: `${stats.completionRate}%` }}
                    />
                  </div>
                </div>
              </div>
            </div>
          )}
        </>
      ) : (
        /* Drop-off tab */
        activeTab === 'dropoff' ? (
        <>
          {!hasData ? (
            <div className="flex flex-col items-center justify-center py-24">
              <div className="w-12 h-12 rounded-2xl bg-default/50 flex items-center justify-center mb-4">
                <IconLineChart1 className="w-5 h-5 text-muted/40" />
              </div>
              <p className="font-semibold text-[15px] tracking-tight mb-1">
                No drop-off data yet
              </p>
              <p className="text-muted/60 text-[13px] text-center mb-5">
                Once you have responses, you&apos;ll see which questions cause users to leave.
              </p>
              <Button size="sm" className="h-8 text-[13px] rounded-lg">
                <IconShareOs className="h-3.5 w-3.5 mr-1.5" />
                Share your form
              </Button>
            </div>
          ) : (
            <div className="space-y-2">
              {(analytics?.dropOffAnalysis || []).map((item) => (
                <div 
                  key={item.questionId}
                  className="border border-border/40 rounded-2xl p-3 flex items-center gap-3 bg-white dark:bg-surface"
                >
                  <div className="shrink-0 w-7 h-7 rounded-lg bg-default flex items-center justify-center text-[12px] font-medium">
                    {item.questionNumber}
                  </div>
                  <div className="flex-1 min-w-0">
                    <div className="text-[13px] font-medium truncate">{item.questionTitle}</div>
                    <div className="text-[11px] text-muted/60 mt-0.5">
                      {item.answered} answered · {item.dropOffs} drop-offs
                    </div>
                  </div>
                  <div className="shrink-0 w-28">
                    <div className="w-full h-1.5 bg-default rounded-full overflow-hidden">
                      <div 
                        className={cn(
                          "h-full rounded-full transition-all",
                          item.answerRate > 80 ? "bg-green-500" :
                          item.answerRate > 50 ? "bg-yellow-500" :
                          "bg-red-500"
                        )}
                        style={{ width: `${item.answerRate}%` }}
                      />
                    </div>
                  </div>
                  <div className="shrink-0 w-10 text-right text-[12px] font-medium">
                    {item.answerRate}%
                  </div>
                </div>
              ))}
              
              {(!analytics?.dropOffAnalysis || analytics.dropOffAnalysis.length === 0) && (
                <div className="text-center py-10 text-muted/60">
                  <p className="text-[13px]">No question data available.</p>
                  <p className="text-[11px] mt-0.5">Add questions to your form to see drop-off analytics.</p>
                </div>
              )}
            </div>
          )}
        </>
        ) : (
        /* AI Insights tab */
        <div className="min-h-80">
          <AIInsightsPanel formId={form.id} responseCount={responses.length} />
        </div>
      ))}
    </div>
  )
}
