import { Metadata } from 'next'

const siteUrl = 'https://www.zevform.com'

export const metadata: Metadata = {
  title: 'Contact Us - Get Help with Zevform | Support & Sales',
  description: 'Have questions about Zevform? Contact our support team for help with forms, integrations, billing, or enterprise solutions. We typically respond within 24 hours.',
  keywords: [
    'contact zevform',
    'zevform support',
    'zevform help',
    'form builder support',
    'zevform sales',
  ],
  openGraph: {
    title: 'Contact Zevform - We\'re Here to Help',
    description: 'Get help with your forms. Our team responds within 24 hours.',
    url: `${siteUrl}/contact`,
    images: [{
      url: `${siteUrl}/api/og?title=Contact+Us&description=Get+help+with+your+forms.+We+respond+within+24+hours`,
      width: 1200,
      height: 630,
      alt: 'Contact Zevform',
    }],
  },
  twitter: {
    card: 'summary_large_image',
    title: 'Contact Zevform - We\'re Here to Help',
    description: 'Get help with your forms. Our team responds within 24 hours.',
    images: [`${siteUrl}/api/og?title=Contact+Us&description=Get+help+with+your+forms.+We+respond+within+24+hours`],
  },
  alternates: {
    canonical: `${siteUrl}/contact`,
  },
}

export default function ContactLayout({
  children,
}: {
  children: React.ReactNode
}) {
  return children
}
