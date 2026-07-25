/**
 * Vercel Domains API Integration
 * 
 * Manages custom domains via Vercel's API for the deployed project.
 * Users CNAME their domain to bccf2b63ee5f8a61.vercel-dns-016.com.
 * Vercel handles SSL issuance automatically.
 * 
 * Required env vars:
 *   VERCEL_API_TOKEN  — API token from https://vercel.com/account/tokens
 *   VERCEL_PROJECT_ID — Project ID from Vercel dashboard → Settings → General
 *   VERCEL_TEAM_ID    — (Optional) Team ID if project is under a team
 */

const VERCEL_API_URL = 'https://api.vercel.com'

interface VercelDomainConfig {
  name: string
  apexName: string
  verified: boolean
  verification?: Array<{
    type: string
    domain: string
    value: string
    reason: string
  }>
  gitBranch?: string | null
  redirect?: string | null
  redirectStatusCode?: number | null
}

interface AddDomainResponse {
  success: boolean
  domain?: VercelDomainConfig
  error?: string
}

interface RemoveDomainResponse {
  success: boolean
  error?: string
}

interface DomainStatusResponse {
  configured: boolean
  verified: boolean
  sslReady: boolean
  error?: string
}

function getHeaders(): HeadersInit {
  const token = process.env.VERCEL_API_TOKEN
  if (!token) {
    throw new Error('VERCEL_API_TOKEN environment variable is required')
  }
  return {
    Authorization: `Bearer ${token}`,
    'Content-Type': 'application/json',
  }
}

function getProjectId(): string {
  const projectId = process.env.VERCEL_PROJECT_ID
  if (!projectId) {
    throw new Error('VERCEL_PROJECT_ID environment variable is not set')
  }
  return projectId
}

function getTeamParam(): string {
  const teamId = process.env.VERCEL_TEAM_ID
  return teamId ? `&teamId=${teamId}` : ''
}

/**
 * Check if Vercel API is configured
 */
export function isVercelConfigured(): boolean {
  return !!(process.env.VERCEL_API_TOKEN && process.env.VERCEL_PROJECT_ID)
}

/**
 * Add a custom domain to the Vercel project.
 * Vercel handles SSL provisioning automatically.
 */
export async function addDomain(domain: string): Promise<AddDomainResponse> {
  try {
    const projectId = getProjectId()
    const url = `${VERCEL_API_URL}/v10/projects/${projectId}/domains?${getTeamParam()}`

    const response = await fetch(url, {
      method: 'POST',
      headers: getHeaders(),
      body: JSON.stringify({ name: domain }),
    })

    const data = await response.json()

    if (!response.ok) {
      const errorMsg = data.error?.message || 'Failed to add domain to Vercel'
      return { success: false, error: errorMsg }
    }

    return {
      success: true,
      domain: data,
    }
  } catch (error) {
    console.error('Error adding domain to Vercel:', error)
    return {
      success: false,
      error: error instanceof Error ? error.message : 'Unknown error occurred',
    }
  }
}

/**
 * Remove a custom domain from the Vercel project.
 */
export async function removeDomain(domain: string): Promise<RemoveDomainResponse> {
  try {
    const projectId = getProjectId()
    const url = `${VERCEL_API_URL}/v9/projects/${projectId}/domains/${encodeURIComponent(domain)}?${getTeamParam()}`

    const response = await fetch(url, {
      method: 'DELETE',
      headers: getHeaders(),
    })

    if (!response.ok && response.status !== 404) {
      const data = await response.json()
      return {
        success: false,
        error: data.error?.message || 'Failed to remove domain from Vercel',
      }
    }

    return { success: true }
  } catch (error) {
    console.error('Error removing domain from Vercel:', error)
    return {
      success: false,
      error: error instanceof Error ? error.message : 'Unknown error occurred',
    }
  }
}

/**
 * Get the status of a domain on Vercel (config check + verification).
 */
export async function getDomainStatus(domain: string): Promise<DomainStatusResponse> {
  try {
    const projectId = getProjectId()

    // Check domain configuration
    const configUrl = `${VERCEL_API_URL}/v6/domains/${encodeURIComponent(domain)}/config?${getTeamParam()}`
    const configRes = await fetch(configUrl, { headers: getHeaders() })
    const configData = await configRes.json()

    // Check domain in project
    const domainUrl = `${VERCEL_API_URL}/v9/projects/${projectId}/domains/${encodeURIComponent(domain)}?${getTeamParam()}`
    const domainRes = await fetch(domainUrl, { headers: getHeaders() })
    const domainData = await domainRes.json()

    const configured = configData.misconfigured === false
    const verified = domainData.verified === true

    return {
      configured,
      verified,
      sslReady: configured && verified,
    }
  } catch (error) {
    console.error('Error checking domain status on Vercel:', error)
    return {
      configured: false,
      verified: false,
      sslReady: false,
      error: error instanceof Error ? error.message : 'Unknown error occurred',
    }
  }
}
