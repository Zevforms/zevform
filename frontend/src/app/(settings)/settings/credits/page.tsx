'use client'

import { useState, useEffect } from 'react'
import { Button } from '@/components/ui/button'
import { Badge } from '@/components/ui/badge'
import { IconSparkle } from '@central-icons-react/round-outlined-radius-3-stroke-1.5'
import { toast } from '@heroui/react'
import { cn } from '@/lib/utils'
import { CREDIT_PACKS } from '@/lib/plans'
import { PageLoader } from '@/components/ui/page-loader'
import { apiFetch } from '@/lib/api'
import { useWorkspace } from '@/store/workspace'

interface UsageData {
  count: number
  limit: number
  baseLimit: number
  bonusCredits: number
  remaining: number
  plan: string
}

interface CreditPurchase {
  id: string
  pack_id: string
  credits: number
  amount_cents: number
  status: string
  created_at: string
}

export default function CreditsPage() {
  const { activeWorkspace } = useWorkspace()
  const [usage, setUsage] = useState<UsageData | null>(null)
  const [purchases, setPurchases] = useState<CreditPurchase[]>([])
  const [loading, setLoading] = useState(true)
  const [buying, setBuying] = useState<string | null>(null)

  useEffect(() => {
    const params = new URLSearchParams(window.location.search)
    if (params.get('purchase') === 'success') {
      toast.success('Payment successful! Credits will be added shortly.')
      window.history.replaceState({}, '', '/settings/credits')
    }
  }, [])

  useEffect(() => {
    async function load() {
      try {
        const [usageRes, historyRes] = await Promise.all([
          apiFetch('/api/ai/count'),
          apiFetch('/api/credits/history'),
        ])
        if (usageRes.ok) {
          setUsage(await usageRes.json())
        }
        if (historyRes.ok) {
          const data = await historyRes.json()
          setPurchases(data.purchases ?? [])
        }
      } catch (error) {
        console.error('Failed to load credits data:', error)
      } finally {
        setLoading(false)
      }
    }
    load()
  }, [])

  const handleBuyPack = async (packId: string) => {
    setBuying(packId)
    try {
      const res = await apiFetch('/api/credits/purchase', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ pack: packId, workspaceId: activeWorkspace?.id }),
      })
      const data = await res.json()
      if (res.ok && data.url) {
        // Redirect to Dodo Payments checkout
        window.location.href = data.url
      } else {
        toast.danger(data.error || 'Failed to purchase credits')
      }
    } catch {
      toast.danger('Something went wrong')
    } finally {
      setBuying(null)
    }
  }

  if (loading) {
    return <PageLoader />
  }

  const used = usage?.count ?? 0
  const limit = usage?.limit ?? 10
  const remaining = usage?.remaining ?? 0
  const percentage = limit > 0 ? Math.min((used / limit) * 100, 100) : 0

  return (
    <div className="px-6 pb-16 max-w-175 mx-auto">
      <h1 className="text-2xl font-semibold tracking-tight">Credits</h1>
      <p className="text-sm text-muted mt-1 mb-8">
        AI credits are used when generating forms with AI.
      </p>

      {/* Current Balance */}
      <h2 className="text-sm font-semibold mb-3">Balance</h2>
      <div className="rounded-lg border border-border/60 bg-white dark:bg-default/30">
        <div className="px-5 py-4">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-3">
              <div className="w-9 h-9 rounded-lg bg-accent/8 flex items-center justify-center shrink-0">
                <IconSparkle className="w-4 h-4 text-accent/70" />
              </div>
              <div>
                <p className="font-medium text-[13px]">AI Credits</p>
                <p className="text-[11px] text-muted/60">
                  {remaining} of {limit} remaining this month
                </p>
              </div>
            </div>
            <div className="text-right">
              <p className="text-2xl font-semibold tabular-nums">{remaining}</p>
              <p className="text-[10px] text-muted/50">available</p>
            </div>
          </div>

          <div className="mt-3">
            <div className="h-1.5 bg-default rounded-full overflow-hidden">
              <div
                className="h-full rounded-full transition-all duration-500"
                style={{
                  width: `${percentage}%`,
                  backgroundColor:
                    percentage >= 80 ? '#ef4444' : percentage >= 50 ? '#f59e0b' : '#10b981',
                }}
              />
            </div>
            <div className="flex justify-between mt-1.5">
              <span className="text-[10px] text-muted/40">{used} used</span>
              <span className="text-[10px] text-muted/40">{limit} total</span>
            </div>
          </div>
        </div>

        {/* Breakdown */}
        <div className="border-t border-border/50">
          <div className="flex items-center justify-between px-5 py-3">
            <span className="text-[12px] text-muted">Plan credits</span>
            <span className="text-[12px] font-medium tabular-nums">{usage?.baseLimit ?? 0}/mo</span>
          </div>
        </div>
      </div>

      {/* Buy Credit Packs */}
      <h2 className="text-sm font-semibold mt-10 mb-3">Buy credits</h2>
      <div className="rounded-lg border border-border/60 bg-white dark:bg-default/30 divide-y divide-border/50">
        {CREDIT_PACKS.map((pack) => (
          <div key={pack.id} className="flex items-center justify-between px-5 py-4">
            <div className="flex items-center gap-3">
              <div className="w-6 h-6 rounded border border-border/60 bg-white flex items-center justify-center shrink-0">
                <img src="/logo.svg" alt="Zevform" className="w-3.5 h-3.5" />
              </div>
              <div>
                <p className="text-[13px] font-medium">{pack.credits} credits</p>
              </div>
            </div>
            <Button
              size="sm"
              variant="outline"
              className="h-7 text-[12px] px-3"
              onClick={() => handleBuyPack(pack.id)}
              disabled={buying !== null}
            >
              {buying === pack.id ? '...' : `Buy for $${(pack.price / 100).toFixed(0)}`}
            </Button>
          </div>
        ))}
      </div>

      {/* Purchase History */}
      <h2 className="text-sm font-semibold mt-10 mb-3">Purchase history</h2>
      <div className="rounded-lg border border-border/60 bg-white dark:bg-default/30">
        {purchases.length === 0 ? (
          <div className="px-5 py-8 text-center">
            <p className="text-[13px] text-muted">No purchases yet</p>
          </div>
        ) : (
          <div className="divide-y divide-border/50">
            {purchases.map((purchase) => (
              <div key={purchase.id} className="flex items-center justify-between px-5 py-3">
                <div>
                  <p className="text-[13px] font-medium">
                    {purchase.credits} credits
                  </p>
                  <p className="text-[11px] text-muted/60">
                    {new Date(purchase.created_at).toLocaleDateString('en-US', {
                      month: 'short',
                      day: 'numeric',
                      year: 'numeric',
                    })}
                  </p>
                </div>
                <div className="flex items-center gap-2">
                  <span className="text-[12px] tabular-nums font-medium">
                    ${(purchase.amount_cents / 100).toFixed(2)}
                  </span>
                  <Badge
                    variant="secondary"
                    className={cn(
                      'text-[10px] px-1.5 py-0 h-4 font-normal',
                      purchase.status === 'active' && 'text-green-600',
                      purchase.status === 'expired' && 'text-muted',
                      purchase.status === 'refunded' && 'text-red-600',
                    )}
                  >
                    {purchase.status}
                  </Badge>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  )
}
