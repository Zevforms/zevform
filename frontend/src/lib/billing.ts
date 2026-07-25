import { cookies } from 'next/headers'
import { serverFetch } from '@/lib/api'

export type SubscriptionPlan = 'pro'

export interface Subscription {
  id: string
  workspace_id: string
  dodo_customer_id: string | null
  dodo_subscription_id: string | null
  plan: SubscriptionPlan
  billing_cycle: 'monthly' | 'yearly' | null
  status: 'active' | 'cancelled' | 'on_hold' | 'expired' | 'failed' | 'pending'
  current_period_start: string | null
  current_period_end: string | null
  cancelled_at: string | null
  created_at: string
  updated_at: string
}

// Plan limits for features
export const PLAN_LIMITS = {
  pro: {
    forms: Infinity,
    responsesPerMonth: Infinity,
    teamMembers: Infinity,
    customDomains: Infinity,
    apiAccess: true,
    branding: false, // No branding
    analytics: 'advanced',
    fileUploads: true,
    webhooks: true,
  },
} as const

// Pricing in cents
export const PLAN_PRICING = {
  pro: {
    monthly: 2000, // $20/month
    yearly: 20000, // $200/year (saves $40 - 17% off)
  },
} as const

// Dodo Payments Product IDs (from env vars)
export const PRODUCT_IDS = {
  pro: {
    monthly: process.env.DODO_PRODUCT_PRO_MONTHLY || '',
    yearly: process.env.DODO_PRODUCT_PRO_YEARLY || '',
  },
  credits: {
    pack_50: process.env.DODO_PRODUCT_CREDITS_50 || '',
    pack_200: process.env.DODO_PRODUCT_CREDITS_200 || '',
    pack_500: process.env.DODO_PRODUCT_CREDITS_500 || '',
    pack_1000: process.env.DODO_PRODUCT_CREDITS_1000 || '',
  },
} as const

/**
 * Get subscription for a workspace
 */
export async function getWorkspaceSubscription(workspaceId: string): Promise<Subscription | null> {
  const cookieStore = await cookies()
  const cookieHeader = cookieStore.toString()
  
  const res = await serverFetch(`/api/billing/subscription?workspace_id=${workspaceId}`, cookieHeader)
  
  if (!res.ok) {
    return null
  }
  
  const data = await res.json()
  return data as Subscription
}

/**
 * Check if a workspace has an active subscription
 */
export async function hasActiveSubscription(workspaceId: string): Promise<boolean> {
  const subscription = await getWorkspaceSubscription(workspaceId)
  if (!subscription) return false
  return subscription.status === 'active'
}

/**
 * Check if a workspace has access to a feature (requires Pro subscription)
 */
export async function hasFeatureAccess(
  workspaceId: string, 
  feature: keyof typeof PLAN_LIMITS.pro
): Promise<boolean> {
  const subscription = await getWorkspaceSubscription(workspaceId)
  
  if (!subscription || subscription.status !== 'active') {
    return false // No access without subscription
  }
  
  const planLimits = PLAN_LIMITS[subscription.plan]
  if (!planLimits) return false
  
  return planLimits[feature] as boolean
}

/**
 * Get the limit for a feature for a workspace
 */
export async function getFeatureLimit(
  workspaceId: string,
  feature: keyof typeof PLAN_LIMITS.pro
): Promise<number | boolean | string | null> {
  const subscription = await getWorkspaceSubscription(workspaceId)
  
  if (!subscription || subscription.status !== 'active') {
    return null // No access
  }
  
  const planLimits = PLAN_LIMITS[subscription.plan]
  if (!planLimits) return null
  
  return planLimits[feature]
}

/**
 * Check if subscription is active (not cancelled, expired, or failed)
 */
export function isSubscriptionActive(subscription: Subscription): boolean {
  return subscription.status === 'active'
}

/**
 * Get days until subscription expires
 */
export function getDaysUntilExpiry(subscription: Subscription): number | null {
  if (!subscription.current_period_end) return null
  
  const endDate = new Date(subscription.current_period_end)
  const now = new Date()
  const diffTime = endDate.getTime() - now.getTime()
  const diffDays = Math.ceil(diffTime / (1000 * 60 * 60 * 24))
  
  return diffDays > 0 ? diffDays : 0
}
