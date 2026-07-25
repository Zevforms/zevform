import { Metadata } from 'next'

const siteUrl = 'https://www.zevform.com'

export const metadata: Metadata = {
  title: 'Privacy Policy | Zevform',
  description: 'Learn how Zevform protects your data. Our privacy policy covers data collection, storage, processing, and your rights under GDPR and other regulations.',
  openGraph: {
    title: 'Privacy Policy | Zevform',
    description: 'How Zevform collects, uses, and protects your data.',
    url: `${siteUrl}/privacy`,
    images: [{
      url: `${siteUrl}/api/og?title=Privacy+Policy&description=How+we+protect+your+data`,
      width: 1200,
      height: 630,
      alt: 'Zevform Privacy Policy',
    }],
  },
  twitter: {
    card: 'summary_large_image',
    title: 'Privacy Policy | Zevform',
    description: 'How Zevform collects, uses, and protects your data.',
    images: [`${siteUrl}/api/og?title=Privacy+Policy&description=How+we+protect+your+data`],
  },
  alternates: {
    canonical: `${siteUrl}/privacy`,
  },
}

export default function PrivacyLayout({
  children,
}: {
  children: React.ReactNode
}) {
  return children
}
