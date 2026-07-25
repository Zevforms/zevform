import { Metadata } from 'next'

const siteUrl = 'https://www.zevform.com'

export const metadata: Metadata = {
  title: 'Terms of Service | Zevform',
  description: 'Read Zevform terms of service. Understand your rights, obligations, and our policies for using the Zevform form builder platform.',
  openGraph: {
    title: 'Terms of Service | Zevform',
    description: 'Zevform terms of service and usage policies.',
    url: `${siteUrl}/terms`,
    images: [{
      url: `${siteUrl}/api/og?title=Terms+of+Service&description=Usage+policies+and+your+rights`,
      width: 1200,
      height: 630,
      alt: 'Zevform Terms of Service',
    }],
  },
  twitter: {
    card: 'summary_large_image',
    title: 'Terms of Service | Zevform',
    description: 'Zevform terms of service and usage policies.',
    images: [`${siteUrl}/api/og?title=Terms+of+Service&description=Usage+policies+and+your+rights`],
  },
  alternates: {
    canonical: `${siteUrl}/terms`,
  },
}

export default function TermsLayout({
  children,
}: {
  children: React.ReactNode
}) {
  return children
}
