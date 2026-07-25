import { Metadata } from 'next'

const siteUrl = 'https://www.zevform.com'

export const metadata: Metadata = {
  title: 'About Zevform - Our Mission to Make Forms Beautiful & Free',
  description: 'Learn about Zevform - the free, beautiful form builder created to democratize data collection. Our mission is to make professional forms accessible to everyone.',
  keywords: [
    'about zevform',
    'zevform company',
    'form builder company',
    'who made zevform',
    'zevform mission',
  ],
  openGraph: {
    title: 'About Zevform - Beautiful Forms for Everyone',
    description: 'Our mission is to make professional, beautiful forms accessible to everyone - for free.',
    url: `${siteUrl}/about`,
    images: [{
      url: `${siteUrl}/api/og?title=About+Zevform&description=Our+mission+to+make+forms+beautiful+and+free`,
      width: 1200,
      height: 630,
      alt: 'About Zevform',
    }],
  },
  twitter: {
    card: 'summary_large_image',
    title: 'About Zevform - Beautiful Forms for Everyone',
    description: 'Our mission is to make professional, beautiful forms accessible to everyone.',
    images: [`${siteUrl}/api/og?title=About+Zevform&description=Our+mission+to+make+forms+beautiful+and+free`],
  },
  alternates: {
    canonical: `${siteUrl}/about`,
  },
}

export default function AboutLayout({
  children,
}: {
  children: React.ReactNode
}) {
  return children
}
