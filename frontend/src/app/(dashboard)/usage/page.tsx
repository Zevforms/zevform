'use client'

import { useState, useEffect } from 'react'
import { Button } from '@/components/ui/button'
import { PageLoader } from '@/components/ui/page-loader'
import { IconSparkle } from '@central-icons-react/round-outlined-radius-3-stroke-1.5'
import { useRouter } from 'next/navigation'
import { apiFetch } from '@/lib/api'

interface UsageData {
  count: number
  limit: number | null
  remaining: number | null
  plan: 'free' | 'pro'
}

export default function UsagePage() {
  const [usage, setUsage] = useState<UsageData | null>(null)
  const [loading, setLoading] = useState(true)
  const router = useRouter()

  useEffect(() => {
    async function loadUsage() {
      try {
        const res = await apiFetch('/api/ai/count')
        if (res.ok) {
          const data = await res.json()
          setUsage(data)
        }
      } catch (error) {
        console.error('Failed to load usage:', error)
      } finally {
        setLoading(false)
      }
    }
    loadUsage()
  }, [])

  if (loading) {
    return <PageLoader />
  }

  const isPro = usage?.plan === 'pro'
  const used = usage?.count ?? 0
  const limit = usage?.limit ?? 10
  const remaining = usage?.remaining ?? 0
  const percentage = isPro ? 0 : limit > 0 ? Math.min((used / limit) * 100, 100) : 0

  return (
    <div className="space-y-8">
      {/* Header */}
      <div className="flex items-start justify-between">
        <div>
          <h1 className="text-[17px] font-semibold tracking-tight">Usage</h1>
          <p className="text-[13px] text-muted/80 mt-0.5">
            Track your AI credits and usage
          </p>
        </div>
        {!isPro && (
          <Button
            size="sm"
            className="h-8 text-[12px] gap-1"
            onClick={() => router.push('/billing')}
          >
            Upgrade to Pro
          </Button>
        )}
      </div>

      {/* AI Credits */}
      <div className="border border-border/50 rounded-2xl divide-y divide-border/50">
        {/* Credit summary row */}
        <div className="px-4 py-4">
          <div className="flex items-center justify-between mb-3">
            <div className="flex items-center gap-3">
              <div className="w-7 h-7 rounded-lg bg-accent/8 flex items-center justify-center shrink-0">
                <IconSparkle className="w-3.5 h-3.5 text-accent/70" />
              </div>
              <div>
                <p className="font-medium text-[13px]">AI Form Credits</p>
                <p className="text-[11px] text-muted/50">
                  {isPro ? 'Unlimited on Pro plan' : `${remaining} of ${limit} credits remaining`}
                </p>
              </div>
            </div>
            <div className="text-right">
              <p className="text-[20px] font-semibold tabular-nums">{used}</p>
              <p className="text-[10px] text-muted/50">used</p>
            </div>
          </div>

          {/* Progress bar */}
          {!isPro && (
            <div>
              <div className="h-1.5 bg-default rounded-full overflow-hidden">
                <div
                  className="h-full rounded-full transition-all duration-500"
                  style={{
                    width: `${percentage}%`,
                    backgroundColor: percentage >= 80 ? '#ef4444' : percentage >= 50 ? '#f59e0b' : '#10b981',
                  }}
                />
              </div>
              <div className="flex justify-between mt-1.5">
                <span className="text-[10px] text-muted/40">{used} used</span>
                <span className="text-[10px] text-muted/40">{limit} total</span>
              </div>
            </div>
          )}
        </div>

        {/* Stats row */}
        <div className="grid grid-cols-3 divide-x divide-border/50">
          <div className="px-4 py-3">
            <p className="text-[10px] text-muted/50 uppercase tracking-wider">Used</p>
            <p className="text-[16px] font-semibold mt-0.5 tabular-nums">{used}</p>
          </div>
          <div className="px-4 py-3">
            <p className="text-[10px] text-muted/50 uppercase tracking-wider">Remaining</p>
            <p className="text-[16px] font-semibold mt-0.5 tabular-nums">{isPro ? '∞' : remaining}</p>
          </div>
          <div className="px-4 py-3">
            <p className="text-[10px] text-muted/50 uppercase tracking-wider">Plan</p>
            <p className="text-[16px] font-semibold mt-0.5 capitalize">{usage?.plan ?? 'free'}</p>
          </div>
        </div>
      </div>

    </div>
  )
}
