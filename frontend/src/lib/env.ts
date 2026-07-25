// Environment variable validation
// This file should be imported in the root layout to validate env vars at startup

const requiredEnvVars = [
  'NEXT_PUBLIC_API_URL',
] as const

const optionalEnvVars = [
  'NEXT_PUBLIC_APP_URL',
] as const

export function validateEnv() {
  const missing: string[] = []
  
  for (const envVar of requiredEnvVars) {
    if (!process.env[envVar]) {
      missing.push(envVar)
    }
  }
  
  if (missing.length > 0) {
    throw new Error(
      `Missing required environment variables:\n${missing.map(v => `  - ${v}`).join('\n')}\n\nPlease check your .env.local file.`
    )
  }

  // Warn about optional but recommended vars
  if (typeof window === 'undefined') {
    for (const envVar of optionalEnvVars) {
      if (!process.env[envVar]) {
        console.warn(`⚠️  Optional env var ${envVar} is not set`)
      }
    }
  }
}

export function getEnv(key: string, fallback?: string): string {
  const value = process.env[key]
  if (!value && !fallback) {
    throw new Error(`Environment variable ${key} is required but not set`)
  }
  return value || fallback!
}

// The api.url value defaults to empty string at module load time to avoid build-time
// crashes. Call validateEnv() at app startup to ensure NEXT_PUBLIC_API_URL is set.
export const env = {
  api: {
    get url(): string {
      const url = process.env.NEXT_PUBLIC_API_URL || ''
      if (!url && typeof window !== 'undefined') {
        console.error('NEXT_PUBLIC_API_URL is not set. API calls will fail.')
      }
      return url
    },
  },
  app: {
    url: process.env.NEXT_PUBLIC_APP_URL || 'http://localhost:3000',
  },
}
