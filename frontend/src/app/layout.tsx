import type { Metadata } from "next";
import { Inter } from "next/font/google";
import { Toaster } from "@/components/ui/sonner";
import { Analytics } from "@vercel/analytics/react";
import "./globals.css";

const siteUrl = "https://www.zevform.com";

const inter = Inter({
  subsets: ["latin"],
  display: "swap",
  variable: "--font-roobert-fallback",
});

export const metadata: Metadata = {
  metadataBase: new URL(siteUrl),
  title: {
    default: "Zevform - Agentic Form Builder",
    template: "%s | Zevform",
  },
  description: "Create stunning, interactive forms for free. Zevform is the best Typeform alternative with unlimited forms, responses & powerful features. Better than Tally, Jotform & Google Forms. Start building beautiful surveys, quizzes & lead capture forms in minutes.",
  keywords: [
    // Primary keywords
    "typeform alternative",
    "free typeform alternative", 
    "tally alternative",
    "jotform alternative",
    "google forms alternative",
    "form builder",
    "free form builder",
    "online form builder",
    // Feature keywords
    "survey maker",
    "quiz maker",
    "lead capture form",
    "contact form builder",
    "feedback form",
    "registration form",
    "order form",
    "application form",
    // Long-tail keywords
    "beautiful form builder",
    "interactive forms",
    "conversational forms",
    "one question at a time form",
    "typeform clone",
    "typeform free alternative",
    "unlimited forms free",
    "no-code form builder",
    "drag and drop form builder",
    // Use case keywords
    "customer feedback form",
    "employee survey",
    "event registration form",
    "job application form",
    "newsletter signup form",
    "waitlist form",
    "NPS survey",
    "customer satisfaction survey",
    // Brand comparisons
    "better than typeform",
    "cheaper than typeform",
    "typeform vs tally",
    "typeform pricing alternative",
  ],
  authors: [{ name: "Zevform" }],
  creator: "Zevform",
  publisher: "Zevform",
  formatDetection: {
    email: false,
    address: false,
    telephone: false,
  },
  alternates: {
    canonical: siteUrl,
  },
  openGraph: {
    type: "website",
    locale: "en_US",
    url: "https://www.zevform.com",
    siteName: "Zevform",
    title: "Zevform — Forms for humans. API for agents.",
    description: "The agentic form builder for modern teams. Beautiful themes, smart analytics, and agentic workflows. Start building for free.",
    images: [
      {
        url: "https://www.zevform.com/api/og?title=Forms+for+humans.+API+for+agents.&description=The+agentic+form+builder+for+modern+teams",
        width: 1200,
        height: 630,
        alt: "Zevform - Agentic Form Builder",
        type: "image/png",
      },
    ],
  },
  twitter: {
    card: "summary_large_image",
    site: "@zevforms",
    creator: "@zevforms",
    title: "Zevform — Forms for humans. API for agents.",
    description: "The agentic form builder for modern teams. Beautiful themes, smart analytics, and agentic workflows. Start building for free.",
    images: ["https://www.zevform.com/api/og?title=Forms+for+humans.+API+for+agents.&description=The+agentic+form+builder+for+modern+teams"],
  },
  robots: {
    index: true,
    follow: true,
    nocache: false,
    googleBot: {
      index: true,
      follow: true,
      noimageindex: false,
      "max-video-preview": -1,
      "max-image-preview": "large",
      "max-snippet": -1,
    },
  },
  verification: {
    // Add these when you have them
    // google: "your-google-verification-code",
    // yandex: "your-yandex-verification-code",
    // bing: "your-bing-verification-code",
  },
  category: "technology",
  classification: "Form Builder Software",
};

// JSON-LD Structured Data
const jsonLd = {
  "@context": "https://schema.org",
  "@graph": [
    {
      "@type": "WebSite",
      "@id": `${process.env.NEXT_PUBLIC_APP_URL || "https://zevform.com"}/#website`,
      url: process.env.NEXT_PUBLIC_APP_URL || "https://zevform.com",
      name: "Zevform",
      description: "Agentic form builder for modern teams. Create beautiful, interactive forms with unlimited responses.",
      publisher: {
        "@id": `${process.env.NEXT_PUBLIC_APP_URL || "https://zevform.com"}/#organization`,
      },
      potentialAction: [
        {
          "@type": "SearchAction",
          target: {
            "@type": "EntryPoint",
            urlTemplate: `${process.env.NEXT_PUBLIC_APP_URL || "https://zevform.com"}/templates?search={search_term_string}`,
          },
          "query-input": "required name=search_term_string",
        },
      ],
    },
    {
      "@type": "Organization",
      "@id": `${process.env.NEXT_PUBLIC_APP_URL || "https://zevform.com"}/#organization`,
      name: "Zevform",
      url: process.env.NEXT_PUBLIC_APP_URL || "https://zevform.com",
      logo: {
        "@type": "ImageObject",
        url: `${process.env.NEXT_PUBLIC_APP_URL || "https://zevform.com"}/logo.svg`,
        width: 512,
        height: 512,
      },
      sameAs: [
        "https://x.com/zevforms",
        "https://www.linkedin.com/company/zevformapp/",
      ],
    },
    {
      "@type": "SoftwareApplication",
      name: "Zevform",
      applicationCategory: "BusinessApplication",
      applicationSubCategory: "Form Builder",
      operatingSystem: "Web Browser",
      offers: {
        "@type": "Offer",
        price: "0",
        priceCurrency: "USD",
        description: "Free plan with unlimited forms and responses",
      },
      aggregateRating: {
        "@type": "AggregateRating",
        ratingValue: "4.9",
        ratingCount: "500",
        bestRating: "5",
        worstRating: "1",
      },
      featureList: [
        "Unlimited Forms",
        "Unlimited Responses", 
        "Conditional Logic",
        "Custom Branding",
        "File Uploads",
        "Payment Collection",
        "Webhooks & Integrations",
        "Analytics Dashboard",
        "Team Collaboration",
        "Custom Domains",
      ],
    },
  ],
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en" className={`${inter.variable} h-full`}>
      <head>
        <script
          type="application/ld+json"
          dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }}
        />
        <link rel="icon" href="/favicon.ico" sizes="any" />
        <link rel="apple-touch-icon" href="/favicon.ico" />
        <link rel="manifest" href="/manifest.json" />
        <meta name="theme-color" content="#09090b" />
      </head>
      <body
        className="antialiased h-full"
      >
          {children}
          <Toaster position="bottom-right" />
          <Analytics />
      </body>
    </html>
  );
}
