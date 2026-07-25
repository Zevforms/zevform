import { Metadata } from 'next'

const siteUrl = 'https://www.zevform.com'

export const metadata: Metadata = {
  title: 'Login - Access Your Forms | Zevform',
  description: 'Sign in to your Zevform account to manage forms, view responses, and analyze submissions. Secure login to your form builder dashboard.',
  openGraph: {
    title: 'Login to Zevform',
    description: 'Access your forms and responses dashboard.',
    url: `${siteUrl}/login`,
    images: [{
      url: `${siteUrl}/api/og?title=Sign+In&description=Access+your+forms+and+dashboard`,
      width: 1200,
      height: 630,
      alt: 'Login to Zevform',
    }],
  },
  twitter: {
    card: 'summary_large_image',
    title: 'Login to Zevform',
    description: 'Access your forms and responses dashboard.',
    images: [`${siteUrl}/api/og?title=Sign+In&description=Access+your+forms+and+dashboard`],
  },
  robots: {
    index: false,
    follow: true,
  },
  alternates: {
    canonical: `${siteUrl}/login`,
  },
}

export default function LoginLayout({
  children,
}: {
  children: React.ReactNode
}) {
  return children
}
