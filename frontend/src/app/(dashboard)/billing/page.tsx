'use client'

import { useState, useEffect } from 'react'
import { useSearchParams } from 'next/navigation'
import { Button } from '@/components/ui/button'
import { Badge } from '@/components/ui/badge'
import { IconCheckmark1, IconCrown, IconBolt, IconBuildings, IconCrossLarge } from '@central-icons-react/round-outlined-radius-3-stroke-1.5'
import { toast } from '@heroui/react'
import { cn } from '@/lib/utils'
import { PageLoader } from '@/components/ui/page-loader'
import { PLANS, FEATURE_GROUPS, type PlanType } from '@/lib/plans'
import { apiFetch } from '@/lib/api'
import { useWorkspace } from '@/store/workspace'

interface Subscription {
  id?: string
  plan: string
  status: string
  billing_cycle: 'monthly' | 'yearly' | null
  current_period_end?: string
}

const COMPARISON_FEATURES = [
  { label: 'Forms', free: 'Unlimited', pro: 'Unlimited', enterprise: 'Unlimited' },
  { label: 'Submissions', free: 'Unlimited', pro: 'Unlimited', enterprise: 'Unlimited' },
  { label: 'File upload size', free: '10 MB', pro: '100 MB', enterprise: '100 MB' },
  { label: 'Storage', free: '1 GB', pro: '10 GB', enterprise: '100 GB' },
  { label: 'Team members', free: '1', pro: 'Unlimited', enterprise: 'Unlimited' },
  { label: 'AI credits/month', free: '10', pro: '100', enterprise: '500' },
  { label: 'Buy extra credits', free: false, pro: true, enterprise: true },
  { label: 'Remove branding', free: false, pro: true, enterprise: true },
  { label: 'Custom domains', free: true, pro: true, enterprise: true },
  { label: 'Custom CSS', free: true, pro: true, enterprise: true },
  { label: 'Partial submissions', free: false, pro: true, enterprise: true },
  { label: 'Advanced analytics', free: false, pro: true, enterprise: true },
  { label: 'Drop-off analytics', free: false, pro: true, enterprise: true },
  { label: 'Respondent emails', free: false, pro: true, enterprise: true },
  { label: 'Custom email domain', free: false, pro: true, enterprise: true },
  { label: 'API access', free: false, pro: true, enterprise: true },
  { label: 'Version history', free: '—', pro: '30 days', enterprise: '365 days' },
  { label: 'Google Analytics & Meta Pixel', free: false, pro: true, enterprise: true },
  { label: 'Priority support', free: false, pro: true, enterprise: true },
  { label: 'SSO / SAML', free: false, pro: false, enterprise: true },
  { label: 'Audit logs', free: false, pro: false, enterprise: true },
  { label: 'Dedicated account manager', free: false, pro: false, enterprise: true },
  { label: 'Data retention control', free: false, pro: false, enterprise: true },
  { label: 'Custom SLA', free: false, pro: false, enterprise: true },
]

function FeatureCell({ value }: { value: boolean | string }) {
  if (typeof value === 'string') {
    return <span className="text-[13px] text-foreground">{value}</span>
  }
  if (value) {
    return <IconCheckmark1 className="w-4 h-4 text-foreground" />
  }
  return <IconCrossLarge className="w-3.5 h-3.5 text-muted/40" />
}

export default function BillingPage() {
  const searchParams = useSearchParams()
  const { activeWorkspace, isLoading: wsLoading } = useWorkspace()
  const workspaceId = activeWorkspace?.id || null
  const [billingCycle, setBillingCycle] = useState<'monthly' | 'yearly'>('yearly')
  const [loading, setLoading] = useState<PlanType | null>(null)
  const [subscription, setSubscription] = useState<Subscription | null>(null)
  const [loadingSubscription, setLoadingSubscription] = useState(true)

  useEffect(() => {
    if (searchParams.get('checkout') === 'success') {
      toast.success('Payment successful! Your subscription is now active.')
      window.history.replaceState({}, '', '/billing')
    }
  }, [searchParams])

  useEffect(() => {
    if (wsLoading || !workspaceId) return

    async function loadData() {
      setLoadingSubscription(true)
      try {
        const subRes = await apiFetch(`/api/billing/subscription?workspaceId=${workspaceId}`)
        if (subRes.ok) {
          const subData = await subRes.json()
          setSubscription(subData.subscription)
        }
      } catch (error) {
        console.error('Failed to load billing data:', error)
      } finally {
        setLoadingSubscription(false)
      }
    }
    loadData()
  }, [workspaceId, wsLoading])

  const handleSubscribe = async (plan: PlanType) => {
    if (plan === 'free' || plan === 'enterprise') return
    if (!workspaceId) {
      toast.danger('No workspace found')
      return
    }

    setLoading(plan)
    try {
      const response = await apiFetch('/api/billing/checkout', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ plan, billingCycle, workspaceId }),
      })
      const data = await response.json()
      if (data.url) {
        window.location.href = data.url
      } else {
        toast.danger(data.error || 'Failed to start checkout')
      }
    } catch {
      toast.danger('Something went wrong')
    } finally {
      setLoading(null)
    }
  }

  const handleManageBilling = async () => {
    if (!workspaceId) return
    setLoading('pro')
    try {
      const response = await apiFetch('/api/billing/portal', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ workspaceId }),
      })
      const data = await response.json()
      if (data.url) {
        window.location.href = data.url
      } else {
        toast.danger(data.error || 'Failed to open billing portal')
      }
    } catch {
      toast.danger('Something went wrong')
    } finally {
      setLoading(null)
    }
  }

  const handleDowngrade = async () => {
    if (!workspaceId) return
    const confirmed = window.confirm(
      'Are you sure you want to downgrade to the Free plan? You will lose access to Pro features at the end of your billing period.'
    )
    if (!confirmed) return

    setLoading('free')
    try {
      const response = await apiFetch('/api/billing/cancel', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ workspaceId }),
      })
      const data = await response.json()
      if (response.ok) {
        toast.success('Your subscription will be cancelled at the end of the billing period')
        const subRes = await apiFetch(`/api/billing/subscription?workspaceId=${workspaceId}`)
        if (subRes.ok) {
          const subData = await subRes.json()
          setSubscription(subData.subscription)
        }
      } else {
        toast.danger(data.error || 'Failed to cancel subscription')
      }
    } catch {
      toast.danger('Something went wrong')
    } finally {
      setLoading(null)
    }
  }

  const currentPlan = (subscription?.plan as PlanType) || 'free'
  const isSubscribed = subscription?.status === 'active'

  if (loadingSubscription) {
    return <PageLoader />
  }

  return (
    <div className="px-6 pb-16">
      <h1 className="text-2xl font-semibold tracking-tight mb-1">Plans</h1>
      <p className="text-sm text-muted mb-8">
        Manage your subscription and billing details.
      </p>

      {/* Current Plan Banner */}
      {isSubscribed && currentPlan !== 'free' && (
        <>
          <h2 className="text-sm font-semibold mb-3">Current plan</h2>
          <div className="bg-white dark:bg-default/30 rounded-lg border border-border/60 mb-8">
            <div className="flex items-center justify-between px-5 py-4">
              <div className="flex items-center gap-3">
                <div className="w-9 h-9 rounded-lg bg-accent/10 flex items-center justify-center">
                  <IconCrown className="w-4.5 h-4.5 text-accent" />
                </div>
                <div>
                  <div className="flex items-center gap-2">
                    <span className="text-[13px] font-medium">Zevform {PLANS[currentPlan].name}</span>
                    <Badge variant="secondary" className="text-[11px] px-1.5 py-0 h-5 font-normal">
                      Active
                    </Badge>
                  </div>
                  <p className="text-[12px] text-muted">
                    {subscription?.billing_cycle === 'yearly' ? 'Yearly' : 'Monthly'} billing
                    {subscription?.current_period_end && (
                      <> · Renews {new Date(subscription.current_period_end).toLocaleDateString()}</>
                    )}
                  </p>
                </div>
              </div>
              <div className="flex items-center gap-2">
                <Button
                  variant="outline"
                  size="sm"
                  className="h-8 text-[13px]"
                  onClick={handleManageBilling}
                  disabled={loading !== null}
                >
                  Manage billing
                </Button>
                <Button
                  variant="ghost"
                  size="sm"
                  className="h-8 text-[13px] text-muted"
                  onClick={handleDowngrade}
                  disabled={loading !== null}
                >
                  Downgrade
                </Button>
              </div>
            </div>
          </div>
        </>
      )}

      {/* Billing Toggle */}
      <div className="flex justify-center mb-6">
        <div className="flex items-center gap-3 bg-default/50 rounded-full px-1 py-1">
          <button
            onClick={() => setBillingCycle('monthly')}
            className={cn(
              'px-4 py-1.5 rounded-full text-[13px] font-medium transition-colors',
              billingCycle === 'monthly'
                ? 'bg-background text-foreground shadow-sm'
                : 'text-muted hover:text-foreground'
            )}
          >
            Monthly
          </button>
          <button
            onClick={() => setBillingCycle('yearly')}
            className={cn(
              'px-4 py-1.5 rounded-full text-[13px] font-medium transition-colors',
              billingCycle === 'yearly'
                ? 'bg-background text-foreground shadow-sm'
                : 'text-muted hover:text-foreground'
            )}
          >
            Yearly
          </button>
        </div>
        {billingCycle === 'yearly' && (
          <span className="text-[12px] text-green-600 dark:text-green-400 font-medium ml-2 self-center">
            Save 17%
          </span>
        )}
      </div>

      {/* Plan columns header */}
      <div className="bg-white dark:bg-default/30 rounded-lg border border-border/60 overflow-hidden">
        {/* Header row */}
        <div className="grid grid-cols-[1fr_200px_200px_200px] border-b border-border/50">
          <div className="px-5 py-4" />
          {/* Free */}
          <div className="px-4 py-4 text-center border-l border-border/50">
            <p className="text-[13px] font-semibold">Free</p>
            <p className="text-[20px] font-semibold mt-1">$0</p>
            <p className="text-[11px] text-muted">forever</p>
          </div>
          {/* Pro */}
          <div className="px-4 py-4 text-center border-l border-border/50">
            <div className="flex items-center justify-center gap-1.5">
              <p className="text-[13px] font-semibold">Pro</p>
              <Badge className="bg-accent/10 text-accent text-[10px] px-1.5 py-0 h-4 font-medium">
                Popular
              </Badge>
            </div>
            <p className="text-[20px] font-semibold mt-1">
              ${billingCycle === 'monthly' ? PLANS.pro.monthlyPrice : PLANS.pro.yearlyPrice}
            </p>
            <p className="text-[11px] text-muted">
              {billingCycle === 'monthly' ? 'per month' : 'per year'}
            </p>
          </div>
          {/* Enterprise */}
          <div className="px-4 py-4 text-center border-l border-border/50">
            <p className="text-[13px] font-semibold">Enterprise</p>
            <p className="text-[20px] font-semibold mt-1">Custom</p>
            <p className="text-[11px] text-muted">contact us</p>
          </div>
        </div>

        {/* Action row */}
        <div className="grid grid-cols-[1fr_200px_200px_200px] border-b border-border/50 bg-white dark:bg-background/50">
          <div className="px-5 py-3" />
          <div className="px-4 py-3 flex justify-center border-l border-border/50">
            {currentPlan === 'free' ? (
              <Button variant="outline" size="sm" className="h-7 text-[12px] w-full" disabled>
                Current plan
              </Button>
            ) : isSubscribed ? (
              <Button
                variant="outline"
                size="sm"
                className="h-7 text-[12px] w-full"
                onClick={handleDowngrade}
                disabled={loading !== null}
              >
                {loading === 'free' ? '...' : 'Downgrade'}
              </Button>
            ) : (
              <Button variant="outline" size="sm" className="h-7 text-[12px] w-full" disabled>
                Current plan
              </Button>
            )}
          </div>
          <div className="px-4 py-3 flex justify-center border-l border-border/50">
            {currentPlan === 'pro' && isSubscribed ? (
              <Button variant="outline" size="sm" className="h-7 text-[12px] w-full" disabled>
                Current plan
              </Button>
            ) : (
              <Button
                size="sm"
                className="h-7 text-[12px] w-full"
                onClick={() => handleSubscribe('pro')}
                disabled={loading !== null}
              >
                {loading === 'pro' ? '...' : 'Upgrade'}
              </Button>
            )}
          </div>
          <div className="px-4 py-3 flex justify-center border-l border-border/50">
            <Button
              variant="outline"
              size="sm"
              className="h-7 text-[12px] w-full"
              onClick={() => window.open('/enterprise', '_blank')}
            >
              Contact us
            </Button>
          </div>
        </div>

        {/* Feature rows */}
        {COMPARISON_FEATURES.map((feature, i) => (
          <div
            key={feature.label}
            className={cn(
              'grid grid-cols-[1fr_200px_200px_200px]',
              i < COMPARISON_FEATURES.length - 1 && 'border-b border-border/50',
              i % 2 === 0 ? 'bg-white dark:bg-background/50' : ''
            )}
          >
            <div className="px-5 py-2.5">
              <span className="text-[13px] text-muted">{feature.label}</span>
            </div>
            <div className="px-4 py-2.5 flex justify-center items-center border-l border-border/50">
              <FeatureCell value={feature.free} />
            </div>
            <div className="px-4 py-2.5 flex justify-center items-center border-l border-border/50">
              <FeatureCell value={feature.pro} />
            </div>
            <div className="px-4 py-2.5 flex justify-center items-center border-l border-border/50">
              <FeatureCell value={feature.enterprise} />
            </div>
          </div>
        ))}
      </div>
    </div>
  )
}
