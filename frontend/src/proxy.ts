import { type NextRequest, NextResponse } from 'next/server'

const API_BASE = process.env.API_URL || process.env.NEXT_PUBLIC_API_URL || 'https://api.zevform.com'

// Main app domains - requests to these go through normal routing
const APP_DOMAINS = [
  'zevform.com',
  'www.zevform.com',
  'localhost:3000',
  'localhost',
]

// In-memory cache for domain lookups (TTL: 5 minutes)
const CACHE_TTL = 5 * 60 * 1000
const domainCache = new Map<string, { data: CachedDomain | null; timestamp: number }>()

interface CachedDomain {
  id: string
  domain: string
  workspace_id: string
  type: 'subdomain' | 'custom'
}

interface CachedDomainUrl {
  form_id: string
  slug: string
  is_default?: boolean
}

const domainUrlCache = new Map<string, { data: CachedDomainUrl[] | null; timestamp: number }>()

function getCachedDomain(host: string): CachedDomain | null | undefined {
  const entry = domainCache.get(host)
  if (!entry) return undefined
  if (Date.now() - entry.timestamp > CACHE_TTL) {
    domainCache.delete(host)
    return undefined
  }
  return entry.data
}

function setCachedDomain(host: string, data: CachedDomain | null) {
  domainCache.set(host, { data, timestamp: Date.now() })
}

function getCachedDomainUrls(domainId: string): CachedDomainUrl[] | null | undefined {
  const entry = domainUrlCache.get(domainId)
  if (!entry) return undefined
  if (Date.now() - entry.timestamp > CACHE_TTL) {
    domainUrlCache.delete(domainId)
    return undefined
  }
  return entry.data
}

function setCachedDomainUrls(domainId: string, data: CachedDomainUrl[] | null) {
  domainUrlCache.set(domainId, { data, timestamp: Date.now() })
}

function getSubdomain(host: string): string | null {
  const cleanHost = host.replace(/:\d+$/, '')
  const match = cleanHost.match(/^([a-z0-9](?:[a-z0-9-]*[a-z0-9])?)\.zevform\.com$/i)
  if (match && match[1] !== 'www') {
    return match[1]
  }
  return null
}

function isCustomDomain(host: string): boolean {
  const cleanHost = host.replace(/:\d+$/, '')
  return !APP_DOMAINS.some(domain => cleanHost === domain) && !cleanHost.endsWith('.zevform.com')
}

// Auth middleware - check JWT token from cookie
function handleAuth(request: NextRequest): NextResponse {
  const token = request.cookies.get('zev_token')?.value
  const pathname = request.nextUrl.pathname

  const protectedPaths = ['/home', '/forms', '/settings', '/billing', '/analytics', '/members', '/templates', '/onboarding', '/api-keys', '/usage', '/domains']
  const isProtectedPath = protectedPaths.some(path => pathname.startsWith(path))

  if (isProtectedPath && !token) {
    const url = request.nextUrl.clone()
    url.pathname = '/login'
    return NextResponse.redirect(url)
  }

  const authPaths = ['/login', '/signup']
  const isAuthPath = authPaths.some(path => pathname.startsWith(path))

  if (isAuthPath && token) {
    const url = request.nextUrl.clone()
    url.pathname = '/home'
    return NextResponse.redirect(url)
  }

  return NextResponse.next()
}

export default async function proxy(request: NextRequest) {
  // CloudFront sends original host via x-cf-original-host (custom header, not overwritten by Vercel)
  const host = request.headers.get('x-cf-original-host') || request.headers.get('x-forwarded-host') || request.headers.get('host') || ''
  
  // Skip custom domain/subdomain handling if API_BASE is not configured
  if (!API_BASE) {
    return handleAuth(request)
  }

  const subdomain = getSubdomain(host)
  if (subdomain) {
    return handleSubdomain(request, subdomain)
  }
  
  if (isCustomDomain(host)) {
    return handleCustomDomain(request, host)
  }
  
  return handleAuth(request)
}

// Internal API helper for domain lookups
async function apiLookup(path: string): Promise<Response> {
  return fetch(`${API_BASE}${path}`, {
    headers: { 'Content-Type': 'application/json' },
    cache: 'no-store',
  })
}

async function handleSubdomain(request: NextRequest, subdomain: string): Promise<NextResponse> {
  const pathname = request.nextUrl.pathname
  
  if (pathname.startsWith('/_next') || pathname.startsWith('/api')) {
    return NextResponse.next()
  }

  try {
    const cacheKey = `sub:${subdomain}`
    let domainData = getCachedDomain(cacheKey)

    if (domainData === undefined) {
      // Look up via Go backend internal endpoint
      const res = await apiLookup(`/internal/domain-lookup?type=subdomain&slug=${subdomain}`)
      if (res.ok) {
        const data = await res.json()
        domainData = data.domain || null
      } else {
        domainData = null
      }
      setCachedDomain(cacheKey, domainData as CachedDomain | null)
    }

    if (!domainData) {
      return notFoundPage('Workspace Not Found', 'This workspace does not exist on Zevform.')
    }

    return resolveFormFromDomain(request, domainData, pathname)
  } catch (error) {
    console.error('Subdomain error:', error)
    return new NextResponse('Internal Server Error', { status: 500 })
  }
}

async function handleCustomDomain(request: NextRequest, host: string): Promise<NextResponse> {
  const pathname = request.nextUrl.pathname
  const cleanHost = host.replace(/:\d+$/, '').replace(/^www\./, '')
  
  if (pathname.startsWith('/_next') || pathname.startsWith('/api')) {
    return NextResponse.next()
  }
  
  try {
    const cacheKey = `custom:${cleanHost}`
    let domainData = getCachedDomain(cacheKey)

    if (domainData === undefined) {
      const res = await apiLookup(`/internal/domain-lookup?type=custom&domain=${cleanHost}`)
      if (res.ok) {
        const data = await res.json()
        domainData = data.domain || null
      } else {
        domainData = null
      }
      setCachedDomain(cacheKey, domainData as CachedDomain | null)
    }

    if (!domainData) {
      return notFoundPage('Domain Not Configured', 'This domain is not connected to a Zevform account or DNS is still propagating.')
    }
    
    return resolveFormFromDomain(request, domainData, pathname)
  } catch (error) {
    console.error('Custom domain error:', error)
    return new NextResponse('Internal Server Error', { status: 500 })
  }
}

async function resolveFormFromDomain(request: NextRequest, domain: CachedDomain, pathname: string): Promise<NextResponse> {
  let domainUrls = getCachedDomainUrls(domain.id)
  if (domainUrls === undefined) {
    const res = await apiLookup(`/internal/domain-urls?domain_id=${domain.id}`)
    if (res.ok) {
      const data = await res.json()
      domainUrls = data.urls || null
    } else {
      domainUrls = null
    }
    setCachedDomainUrls(domain.id, domainUrls as CachedDomainUrl[] | null)
  }

  if (pathname === '/' || pathname === '') {
    const defaultUrl = domainUrls?.find(u => u.is_default)
    if (defaultUrl) {
      return rewriteToForm(request, defaultUrl.form_id)
    }
    if (domainUrls?.length === 1) {
      return rewriteToForm(request, domainUrls[0].form_id)
    }
    return notFoundPage(domain.domain, 'No form is configured for this domain.')
  }

  const slug = pathname.replace(/^\//, '').replace(/\/$/, '')
  const matchedUrl = domainUrls?.find(u => u.slug === slug)
  if (matchedUrl) {
    return rewriteToForm(request, matchedUrl.form_id)
  }

  return notFoundPage('Page Not Found', 'The form you\'re looking for doesn\'t exist at this URL.')
}

function rewriteToForm(request: NextRequest, formId: string): NextResponse {
  const url = request.nextUrl.clone()
  url.pathname = `/f/${formId}`
  url.host = process.env.NEXT_PUBLIC_APP_URL?.replace('https://', '').replace('http://', '') || 'localhost:3000'
  return NextResponse.rewrite(url)
}

function notFoundPage(title: string, message: string): NextResponse {
  return new NextResponse(
    `<!DOCTYPE html>
<html>
  <head><title>${title}</title><style>body{font-family:system-ui,sans-serif;display:flex;align-items:center;justify-content:center;min-height:100vh;margin:0;background:#fafafa}
.c{text-align:center;padding:2rem}h1{color:#18181b;font-size:1.5rem;margin-bottom:0.5rem}p{color:#71717a;font-size:0.875rem}</style></head>
  <body><div class="c"><h1>${title}</h1><p>${message}</p></div></body>
</html>`,
    { status: 404, headers: { 'Content-Type': 'text/html' } }
  )
}

export const config = {
  matcher: [
    '/((?!_next/static|_next/image|favicon.ico|.*\\.(?:svg|png|jpg|jpeg|gif|webp)$).*)',
  ],
}
