import { Metadata } from 'next'

export const metadata: Metadata = {
  title: 'Sign Up Free - Create Beautiful Forms in Seconds | Zevform',
  description: 'Create your free Zevform account. Build stunning forms, surveys & quizzes with unlimited responses. No credit card required. Better than Typeform - start in seconds.',
  keywords: [
    'sign up form builder',
    'create free account',
    'free form builder registration',
    'typeform sign up',
    'free survey maker',
    'create forms free',
  ],
  openGraph: {
    title: 'Sign Up Free - Start Building Beautiful Forms',
    description: 'Join thousands creating amazing forms with Zevform. Free forever with unlimited forms.',
    url: 'https://www.zevform.com/signup',
    images: [{
      url: 'https://www.zevform.com/api/og?title=Get+Started+Free&description=Create+beautiful+forms+in+seconds.+No+credit+card+required',
      width: 1200,
      height: 630,
      alt: 'Sign Up for Zevform',
    }],
  },
  twitter: {
    card: 'summary_large_image',
    title: 'Sign Up Free - Start Building Beautiful Forms',
    description: 'Join thousands creating amazing forms with Zevform. Free forever.',
    images: ['https://www.zevform.com/api/og?title=Get+Started+Free&description=Create+beautiful+forms+in+seconds.+No+credit+card+required'],
  },
  robots: {
    index: true,
    follow: true,
  },
  alternates: {
    canonical: '/signup',
  },
}

export default function SignupLayout({
  children,
}: {
  children: React.ReactNode
}) {
  return children
}
