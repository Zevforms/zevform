import { Metadata } from 'next'

export const metadata: Metadata = {
  title: 'Pricing - Free Form Builder | Zevform vs Typeform Pricing',
  description: 'Compare Zevform pricing with Typeform, Tally, and JotForm. Start free with unlimited forms & responses. Pro plan at $20/mo - 40% cheaper than Typeform. No credit card required.',
  keywords: [
    'zevform pricing',
    'typeform pricing',
    'tally pricing',
    'form builder pricing',
    'free form builder',
    'typeform alternative price',
    'cheap typeform alternative',
    'affordable form builder',
    'form builder comparison',
    'unlimited responses free',
  ],
  openGraph: {
    title: 'Zevform Pricing - 40% Cheaper Than Typeform',
    description: 'Free forever with unlimited forms. Pro at $20/mo vs Typeform $28/mo. Get all features for less.',
    url: 'https://www.zevform.com/pricing',
    images: [{
      url: 'https://www.zevform.com/api/og?title=Simple,+Transparent+Pricing&description=Free+forever.+Pro+at+$20/mo+—+40%25+cheaper+than+Typeform',
      width: 1200,
      height: 630,
      alt: 'Zevform Pricing',
    }],
  },
  twitter: {
    card: 'summary_large_image',
    title: 'Zevform Pricing - 40% Cheaper Than Typeform',
    description: 'Free forever with unlimited forms. Pro at $20/mo vs Typeform $28/mo.',
    images: ['https://www.zevform.com/api/og?title=Simple,+Transparent+Pricing&description=Free+forever.+Pro+at+$20/mo+—+40%25+cheaper+than+Typeform'],
  },
  alternates: {
    canonical: 'https://www.zevform.com/pricing',
  },
}

export default function PricingLayout({
  children,
}: {
  children: React.ReactNode
}) {
  return children
}
