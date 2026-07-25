import { serverFetch } from '@/lib/api'

/**
 * Verify API key by forwarding to Go backend
 * The Go backend handles API key verification via middleware on /api/v1/* routes.
 * This function is kept for any remaining frontend server-side usage.
 */
export async function verifyApiKey(request: Request) {
  const authHeader = request.headers.get('authorization')

  if (!authHeader || !authHeader.startsWith('Bearer ')) {
    return { error: 'Missing or invalid authorization header', status: 401 }
  }

  const apiKey = authHeader.replace('Bearer ', '')

  if (!apiKey.startsWith('zev_') && !apiKey.startsWith('tf_')) {
    return { error: 'Invalid API key format', status: 401 }
  }

  // Forward to Go backend for verification
  const API_URL = process.env.NEXT_PUBLIC_API_URL
  if (!API_URL) {
    return { error: 'API URL not configured', status: 500 }
  }
  const res = await fetch(`${API_URL}/api/v1/forms`, {
    headers: { 'Authorization': `Bearer ${apiKey}` },
  })

  if (!res.ok) {
    return { error: 'Invalid API key', status: 401 }
  }

  // The Go backend validated the key — extract workspace info from the response
  // For now return a minimal success response
  return { workspaceId: 'verified', keyId: 'verified' }
}
