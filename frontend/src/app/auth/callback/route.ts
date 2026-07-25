import { NextResponse } from 'next/server'

export async function GET(request: Request) {
  const { searchParams, origin } = new URL(request.url)
  const accessToken = searchParams.get('access_token')
  const refreshToken = searchParams.get('refresh_token')
  const rawNext = searchParams.get('next') ?? '/home'
  // Only allow same-origin relative paths (no //host or scheme) to prevent
  // open redirects, and escape `<` so values can never break out of the
  // inline <script> context (XSS).
  const next = rawNext.startsWith('/') && !rawNext.startsWith('//') ? rawNext : '/home'
  const js = (value: string) => JSON.stringify(value).replace(/</g, '\\u003c')
  const error = searchParams.get('error')

  if (error) {
    return NextResponse.redirect(`${origin}/login?error=${encodeURIComponent(error)}`)
  }

  if (accessToken && refreshToken) {
    // Set tokens via a redirect page that stores them in localStorage
    const html = `<!DOCTYPE html><html><head><title>Authenticating...</title></head><body>
      <script>
        localStorage.setItem('zev_access_token', ${js(accessToken)});
        localStorage.setItem('zev_refresh_token', ${js(refreshToken)});
        document.cookie = 'zev_token=' + ${js(accessToken)} + '; path=/; max-age=604800; SameSite=Lax';
        window.location.href = ${js(next)};
      </script>
      <p>Authenticating...</p>
    </body></html>`

    return new Response(html, {
      headers: { 'Content-Type': 'text/html' },
    })
  }

  return NextResponse.redirect(`${origin}/login?error=auth_callback_error`)
}
