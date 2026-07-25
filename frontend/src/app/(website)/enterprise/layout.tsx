import { Metadata } from 'next'

const siteUrl = 'https://www.zevform.com'

export const metadata: Metadata = {
  title: 'Enterprise | Zevform - SSO, Audit Logs, Custom SLA',
  description: 'Zevform Enterprise: SSO/SAML, audit logs, unlimited members, dedicated support, and custom SLAs. Built for teams that need security, compliance, and scale.',
  keywords: [
    'enterprise form builder',
    'zevform enterprise',
    'sso form builder',
    'saml form builder',
    'enterprise survey tool',
    'form builder audit logs',
    'hipaa form builder',
    'gdpr form builder',
    'enterprise typeform alternative',
  ],
  openGraph: {
    title: 'Zevform Enterprise — Security & Scale for Teams',
    description: 'SSO, audit logs, unlimited members, dedicated support, and custom SLAs.',
    url: `${siteUrl}/enterprise`,
    images: [{
      url: `${siteUrl}/api/og?title=Zevform+Enterprise&description=SSO,+audit+logs,+unlimited+members,+and+dedicated+support`,
      width: 1200,
      height: 630,
      alt: 'Zevform Enterprise',
    }],
  },
  twitter: {
    card: 'summary_large_image',
    title: 'Zevform Enterprise — Security & Scale for Teams',
    description: 'SSO, audit logs, unlimited members, dedicated support, and custom SLAs.',
    images: [`${siteUrl}/api/og?title=Zevform+Enterprise&description=SSO,+audit+logs,+unlimited+members,+and+dedicated+support`],
  },
  alternates: {
    canonical: `${siteUrl}/enterprise`,
  },
}

export default function EnterpriseLayout({
  children,
}: {
  children: React.ReactNode
}) {
  return children
}
