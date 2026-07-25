import { NextResponse } from 'next/server'

export async function GET(request: Request) {
  const { searchParams, origin } = new URL(request.url)
  const accessToken = searchParams.get('access_token')
  const refreshToken = searchParams.get('refresh_token')
  const next = searchParams.get('next') ?? '/home'
  const error = searchParams.get('error')

  if (error) {
    return NextResponse.redirect(`${origin}/login?error=${encodeURIComponent(error)}`)
  }

  if (accessToken && refreshToken) {
    // Set tokens via a redirect page that stores them in localStorage
    const html = `<!DOCTYPE html><html><head><title>Authenticating...</title></head><body>
      <script>
        localStorage.setItem('zev_access_token', ${JSON.stringify(accessToken)});
        localStorage.setItem('zev_refresh_token', ${JSON.stringify(refreshToken)});
        document.cookie = 'zev_token=' + ${JSON.stringify(accessToken)} + '; path=/; max-age=604800; SameSite=Lax';
        window.location.href = ${JSON.stringify(next)};
      </script>
      <p>Authenticating...</p>
    </body></html>`

    return new Response(html, {
      headers: { 'Content-Type': 'text/html' },
    })
  }

  return NextResponse.redirect(`${origin}/login?error=auth_callback_error`)
}
