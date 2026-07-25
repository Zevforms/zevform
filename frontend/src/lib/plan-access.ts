import { cookies } from 'next/headers'
import { serverFetch } from '@/lib/api'
import { getWorkspaceSubscription } from '@/lib/billing'
import { PLANS, getPlanLimits, hasFeature, getRequiredPlan, type PlanType, type PlanLimits } from './plans'

export interface PlanAccess {
  plan: PlanType
  limits: PlanLimits
  isSubscribed: boolean
  status: 'free' | 'active' | 'past_due' | 'canceled'
  canUse: (feature: keyof PlanLimits) => boolean
  requiredPlan: (feature: keyof PlanLimits) => PlanType
}

/**
 * Get the current plan access for a workspace
 * Use this in server components and API routes
 */
export async function getWorkspacePlanAccess(workspaceId: string): Promise<PlanAccess> {
  const subscription = await getWorkspaceSubscription(workspaceId)
  
  const plan: PlanType = (subscription?.plan as PlanType) || 'free'
  const status = subscription?.status || 'free'
  const isSubscribed = status === 'active'
  
  // If subscription is not active, fall back to free plan
  const effectivePlan: PlanType = isSubscribed ? plan : 'free'
  const limits = getPlanLimits(effectivePlan)
  
  return {
    plan: effectivePlan,
    limits,
    isSubscribed,
    status: status as PlanAccess['status'],
    canUse: (feature: keyof PlanLimits) => hasFeature(effectivePlan, feature),
    requiredPlan: (feature: keyof PlanLimits) => getRequiredPlan(feature),
  }
}

/**
 * Get plan access for the current user's default workspace
 */
export async function getCurrentPlanAccess(): Promise<PlanAccess | null> {
  const cookieStore = await cookies()
  const cookieHeader = cookieStore.toString()
  
  const userRes = await serverFetch('/api/auth/me', cookieHeader)
  if (!userRes.ok) return null
  
  const wsRes = await serverFetch('/api/workspaces', cookieHeader)
  if (!wsRes.ok) {
    return {
      plan: 'free',
      limits: getPlanLimits('free'),
      isSubscribed: false,
      status: 'free',
      canUse: (feature: keyof PlanLimits) => hasFeature('free', feature),
      requiredPlan: (feature: keyof PlanLimits) => getRequiredPlan(feature),
    }
  }
  
  const wsData = await wsRes.json()
  const workspaces = wsData?.workspaces || wsData || []
  const workspace = workspaces[0]
  
  if (!workspace?.id) {
    return {
      plan: 'free',
      limits: getPlanLimits('free'),
      isSubscribed: false,
      status: 'free',
      canUse: (feature: keyof PlanLimits) => hasFeature('free', feature),
      requiredPlan: (feature: keyof PlanLimits) => getRequiredPlan(feature),
    }
  }
  
  return getWorkspacePlanAccess(workspace.id)
}

/**
 * Check if a specific feature is available for a workspace
 */
export async function canUseFeature(workspaceId: string, feature: keyof PlanLimits): Promise<boolean> {
  const access = await getWorkspacePlanAccess(workspaceId)
  return access.canUse(feature)
}

/**
 * Get usage stats for a workspace
 */
export async function getWorkspaceUsage(workspaceId: string): Promise<{
  formCount: number
  responseCount: number
  storageUsedMB: number
  teamMemberCount: number
}> {
  const cookieStore = await cookies()
  const cookieHeader = cookieStore.toString()
  
  // Fetch forms and members in parallel
  const [formsRes, membersRes] = await Promise.all([
    serverFetch(`/api/workspaces/${workspaceId}/forms`, cookieHeader),
    serverFetch(`/api/workspaces/${workspaceId}/members`, cookieHeader),
  ])
  
  const formsData = formsRes.ok ? await formsRes.json() : []
  const forms = formsData?.forms || formsData || []
  const membersData = membersRes.ok ? await membersRes.json() : []
  const members = membersData?.members || membersData || []
  
  // Count responses across all forms
  let responseCount = 0
  const startOfMonth = new Date()
  startOfMonth.setDate(1)
  startOfMonth.setHours(0, 0, 0, 0)
  
  // Fetch response counts for each form (could be optimized with a backend endpoint)
  for (const form of forms) {
    try {
      const resRes = await serverFetch(`/api/forms/${form.id}/responses`, cookieHeader)
      if (resRes.ok) {
        const resData = await resRes.json()
        const responses = resData?.responses || resData || []
        // Count responses this month
        responseCount += responses.filter((r: { created_at: string }) => 
          new Date(r.created_at) >= startOfMonth
        ).length
      }
    } catch {
      // Skip failed response counts
    }
  }
  
  return {
    formCount: forms.length || 0,
    responseCount,
    storageUsedMB: 0, // Storage tracking now handled by S3 — would need a dedicated endpoint
    teamMemberCount: members.length || 1,
  }
}

/**
 * Check if workspace is within plan limits
 */
export async function checkPlanLimits(workspaceId: string): Promise<{
  withinLimits: boolean
  exceededLimits: string[]
}> {
  const access = await getWorkspacePlanAccess(workspaceId)
  const usage = await getWorkspaceUsage(workspaceId)
  const exceededLimits: string[] = []
  
  // Check form limit
  if (access.limits.maxForms !== 'unlimited' && usage.formCount >= access.limits.maxForms) {
    exceededLimits.push('maxForms')
  }
  
  // Check response limit
  if (access.limits.maxResponsesPerMonth !== 'unlimited' && usage.responseCount >= access.limits.maxResponsesPerMonth) {
    exceededLimits.push('maxResponsesPerMonth')
  }
  
  // Check team member limit
  if (access.limits.maxTeamMembers !== 'unlimited' && usage.teamMemberCount >= access.limits.maxTeamMembers) {
    exceededLimits.push('maxTeamMembers')
  }
  
  // Check storage limit
  if (usage.storageUsedMB >= access.limits.maxTotalStorage * 1024) {
    exceededLimits.push('maxTotalStorage')
  }
  
  return {
    withinLimits: exceededLimits.length === 0,
    exceededLimits,
  }
}

// Re-export plan types and helpers
export { PLANS, getPlanLimits, hasFeature, getRequiredPlan, type PlanType, type PlanLimits }
