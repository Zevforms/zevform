'use client'

import Link from 'next/link'
import Image from 'next/image'
import { useState } from 'react'
import { Accordion, Card, Chip } from '@heroui/react'
import { Button } from '@/components/ui/button'
import { Footer } from '@/components/website/footer'
import { SiteCTA } from '@/components/website/site-cta'
import { SiteHeader } from '@/components/website/site-header'
import { AIEraShowcase } from '@/components/website/ai-era-showcase'
import { FormPromptSection } from '@/components/website/form-prompt-section'
import { HowItWorks } from '@/components/website/how-it-works'
import { IconSparkle, IconChevronBottom, IconCrossLarge } from '@central-icons-react/round-outlined-radius-3-stroke-1.5'
import { cn } from '@/lib/utils'

const templates = [
  {
    name: 'Contact Form',
    category: 'Lead Gen',
    fields: [
      { type: 'short', label: 'Name' },
      { type: 'short', label: 'Email' },
      { type: 'long', label: 'Message' },
    ],
  },
  {
    name: 'Customer Feedback',
    category: 'Feedback',
    fields: [
      { type: 'rating' },
      { type: 'long', label: 'Comments' },
      { type: 'short', label: 'Email' },
    ],
  },
  {
    name: 'Event Registration',
    category: 'Registration',
    fields: [
      { type: 'short', label: 'Full Name' },
      { type: 'short', label: 'Email' },
      { type: 'choice', label: 'Ticket Type' },
    ],
  },
  {
    name: 'Job Application',
    category: 'HR',
    fields: [
      { type: 'short', label: 'Name' },
      { type: 'short', label: 'Resume Link' },
      { type: 'long', label: 'Cover Letter' },
    ],
  },
  {
    name: 'Product Survey',
    category: 'Survey',
    fields: [
      { type: 'rating' },
      { type: 'choice', label: 'How often?' },
      { type: 'long', label: 'Suggestions' },
    ],
  },
  {
    name: 'Bug Report',
    category: 'Feedback',
    fields: [
      { type: 'short', label: 'Title' },
      { type: 'choice', label: 'Severity' },
      { type: 'long', label: 'Steps to reproduce' },
    ],
  },
  {
    name: 'Quiz / Assessment',
    category: 'Quiz',
    fields: [
      { type: 'choice', label: 'Question 1' },
      { type: 'choice', label: 'Question 2' },
      { type: 'choice', label: 'Question 3' },
    ],
  },
  {
    name: 'Newsletter Signup',
    category: 'Lead Gen',
    fields: [
      { type: 'short', label: 'Email' },
      { type: 'choice', label: 'Interests' },
    ],
  },
]

const faqs = [
  {
    question: 'How does the free plan work?',
    answer: 'The free plan gives you everything you need to get started: unlimited forms, unlimited submissions, file uploads, integrations with Google Sheets, Notion, Slack, Discord, and more. No credit card required, no time limits. Upgrade to Pro only when you need advanced features like removing branding or custom domains.',
  },
  {
    question: 'Can I upgrade or downgrade anytime?',
    answer: 'Yes! You can upgrade, downgrade, or cancel your plan at any time. When you upgrade, you\'ll be charged immediately. When you downgrade, the change takes effect at the end of your billing cycle.',
  },
  {
    question: 'What payment methods do you accept?',
    answer: 'We accept all major credit cards (Visa, Mastercard, American Express) and many local payment methods through our secure payment processor.',
  },
  {
    question: 'Can I use my own domain?',
    answer: 'Yes! The Pro plan includes custom domain support. You can host your forms on your own domain (e.g., forms.yourcompany.com) for a fully branded experience.',
  },
  {
    question: 'Is my data secure?',
    answer: 'Absolutely. All data is encrypted in transit and at rest. We never sell your data to third parties. You can also delete your data at any time.',
  },
]

export default function HomePage() {
  const [showVideo, setShowVideo] = useState(false)

  return (
    <div className="min-h-screen bg-[#fafafa] dark:bg-background">
      <SiteHeader />

      {/* Hero */}
      <section className="relative isolate overflow-hidden pt-32 sm:pt-40 pb-0 px-4 sm:px-6 lg:px-8 bg-[#fafafa] dark:bg-background">
        <div className="max-w-7xl mx-auto">
          {/* Headline row */}
          <div className="grid lg:grid-cols-[1.4fr_1fr] items-end gap-10 pb-14">
            <div>
              <a
                href="https://github.com/Zevforms/zevform"
                target="_blank"
                rel="noopener noreferrer"
                className="inline-block"
              >
                <Chip size="sm" className="mb-5 hover:bg-default/60 transition-colors cursor-pointer">
                  We&apos;re open source — star us on GitHub
                </Chip>
              </a>
              <h1 className="text-5xl sm:text-6xl lg:text-7xl font-semibold text-foreground leading-[1.05] tracking-tight">
                Forms for humans.<br />
                API for agents.
              </h1>
            </div>
            <div className="max-w-sm lg:justify-self-end">
              <p className="text-lg text-muted leading-relaxed mb-6">
                Agentic form builder with beautiful themes, smart analytics, and agentic workflows.
              </p>
              <div className="flex flex-wrap items-center gap-3">
                <Link href="/signup">
                  <Button className="h-9 rounded-xl px-4 text-[13px] bg-foreground text-background hover:bg-foreground/90">
                    Get Started
                  </Button>
                </Link>
                <Link href="/contact">
                  <Button variant="secondary" className="h-9 rounded-xl px-4 text-[13px] border-border">
                    Contact Us
                  </Button>
                </Link>
              </div>
            </div>
          </div>

          {/* Product image card over the artwork */}
          <div className="relative max-w-350 mx-auto w-full">
            <div className="rounded-t-3xl overflow-hidden bg-white dark:bg-surface border border-b-0 border-border/40 p-2 sm:p-3">
              <Image
                src="/productimage.png"
                alt="Zevform dashboard preview"
                width={1400}
                height={875}
                className="w-full h-auto rounded-t-2xl"
                priority
              />
            </div>
            {/* Fade gradient at bottom */}
            <div className="absolute inset-x-0 bottom-0 h-20 sm:h-32 bg-linear-to-t from-[#fafafa] dark:from-background to-transparent pointer-events-none" />
          </div>
        </div>
      </section>

      {/* Features */}
      <section id="features" className="py-24 px-4 sm:px-6 lg:px-8 bg-[#fafafa] dark:bg-background">
        <div className="max-w-7xl mx-auto">
          <div className="text-center mb-8">
            <Chip size="sm" className="mb-5">
              <IconSparkle className="h-3 w-3 mr-1.5 text-foreground/50" />
              Everything included
            </Chip>
            <h2 className="text-3xl md:text-5xl font-semibold text-foreground mb-4 tracking-tight">
              Built for the AI era
            </h2>
          </div>


          <AIEraShowcase />
        </div>
      </section>

      <FormPromptSection />

      {/* Integrations */}
      <section id="integrations" className="py-24 px-4 sm:px-6 lg:px-8">
        <div className="max-w-7xl mx-auto">
          <div className="text-center mb-16">
            <h2 className="text-3xl md:text-5xl font-semibold text-foreground mb-4 tracking-tight">
              Connect with your favorite tools
            </h2>
            <p className="text-lg text-muted/80 max-w-2xl mx-auto">
              Seamlessly integrate Zevform with the tools you already use to automate your workflows.
            </p>
          </div>

          <div className="relative">
            {/* Edge fades */}
            <div className="pointer-events-none absolute inset-y-0 left-0 w-24 sm:w-40 z-10 bg-gradient-to-r from-[#fafafa] dark:from-background to-transparent" />
            <div className="pointer-events-none absolute inset-y-0 right-0 w-24 sm:w-40 z-10 bg-gradient-to-l from-[#fafafa] dark:from-background to-transparent" />

            <div className="flex items-center justify-between gap-8 sm:gap-12 overflow-hidden px-6">
              {[
                { name: 'Slack', logo: '/slack.svg', size: 40 },
                { name: 'Google Sheets', logo: '/sheets.svg', size: 32 },
                { name: 'Notion', logo: '/notion.svg', size: 32 },
                { name: 'Discord', logo: '/discord.svg', size: 32 },
                { name: 'Stripe', logo: '/stripe.svg', size: 44 },
                { name: 'Polar', logo: '/polar.svg', size: 32 },
                { name: 'Dodo Payments', logo: '/dodo.svg', size: 32 },
              ].map((integration) => (
                <Image
                  key={integration.name}
                  src={integration.logo}
                  alt={integration.name}
                  width={integration.size}
                  height={integration.size}
                  className="shrink-0"
                />
              ))}
            </div>
          </div>
        </div>
      </section>

      {/* Security - hidden for now
      <section className="py-16 px-4 sm:px-6 lg:px-8">
        <div className="max-w-7xl mx-auto">
          <div className="flex flex-wrap justify-center items-center gap-8 md:gap-16">
            <div className="flex items-center gap-3">
              <div className="h-9 w-9 rounded-lg bg-default/60 flex items-center justify-center">
                <IconShield className="h-4 w-4 text-foreground/70" />
              </div>
              <div>
                <p className="font-medium text-foreground text-[13px]">GDPR Compliant</p>
                <p className="text-[11px] text-muted/60">EU data protection</p>
              </div>
            </div>
            <div className="flex items-center gap-3">
              <div className="h-9 w-9 rounded-lg bg-default/60 flex items-center justify-center">
                <IconLock className="h-4 w-4 text-foreground/70" />
              </div>
              <div>
                <p className="font-medium text-foreground text-[13px]">SSL Encrypted</p>
                <p className="text-[11px] text-muted/60">256-bit encryption</p>
              </div>
            </div>
            <div className="flex items-center gap-3">
              <div className="h-9 w-9 rounded-lg bg-default/60 flex items-center justify-center">
                <IconShieldCheck className="h-4 w-4 text-foreground/70" />
              </div>
              <div>
                <p className="font-medium text-foreground text-[13px]">SOC 2 Type I</p>
                <p className="text-[11px] text-muted/60">Enterprise security</p>
              </div>
            </div>
          </div>
        </div>
      </section>
      */}

      <HowItWorks />

      {/* Templates */}
      <section className="py-24 px-4 sm:px-6 lg:px-8">
        <div className="max-w-7xl mx-auto">
          <div className="text-center mb-16">
            <h2 className="text-3xl md:text-5xl font-semibold text-foreground mb-4 tracking-tight">
              Start with a template
            </h2>
            <p className="text-lg text-muted/80 max-w-2xl mx-auto">
              Pick a template and customize it, or let AI build one from scratch.
            </p>
          </div>

          <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
            {templates.map((template) => (
              <Link key={template.name} href="/signup" className="group block">
                <Card className="p-0 rounded-2xl hover:border-foreground/20 transition-all duration-300 overflow-hidden flex flex-col h-full">
                {/* Visual preview */}
                <div className="px-4 pt-4 pb-3 flex-1 flex flex-col">
                  <div className="rounded-lg bg-default/40 border border-border/30 p-3 space-y-2 flex-1 flex flex-col justify-center">
                    {template.fields.map((field, i) => (
                      <div key={i}>
                        {field.type === 'short' && (
                          <div>
                            <div className="h-1.5 w-10 bg-default/15 rounded-full mb-1" />
                            <div className="h-5 w-full bg-white dark:bg-background rounded border border-border/40" />
                          </div>
                        )}
                        {field.type === 'long' && (
                          <div>
                            <div className="h-1.5 w-12 bg-default/15 rounded-full mb-1" />
                            <div className="h-10 w-full bg-white dark:bg-background rounded border border-border/40" />
                          </div>
                        )}
                        {field.type === 'rating' && (
                          <div>
                            <div className="h-1.5 w-8 bg-default/15 rounded-full mb-1.5" />
                            <div className="flex gap-1">
                              {[...Array(5)].map((_, j) => (
                                <div key={j} className={cn(
                                  "h-4 w-4 rounded-full border",
                                  j < 3 ? "bg-foreground/10 border-foreground/20" : "border-border/40 bg-white dark:bg-background"
                                )} />
                              ))}
                            </div>
                          </div>
                        )}
                        {field.type === 'choice' && (
                          <div>
                            <div className="h-1.5 w-14 bg-default/15 rounded-full mb-1.5" />
                            <div className="space-y-1">
                              {[...Array(3)].map((_, j) => (
                                <div key={j} className="flex items-center gap-1.5">
                                  <div className={cn(
                                    "h-2.5 w-2.5 rounded-full border",
                                    j === 0 ? "bg-foreground/15 border-foreground/25" : "border-border/50 bg-white dark:bg-background"
                                  )} />
                                  <div className="h-1.5 rounded-full bg-default/10" style={{ width: `${40 + j * 12}%` }} />
                                </div>
                              ))}
                            </div>
                          </div>
                        )}
                      </div>
                    ))}
                    {/* Submit button mock */}
                    <div className="pt-1">
                      <div className="h-5 w-14 rounded bg-foreground/10" />
                    </div>
                  </div>
                </div>
                {/* Label */}
                <div className="px-4 pb-4">
                  <h3 className="text-[14px] font-semibold text-foreground mb-0.5 group-hover:text-foreground/80 transition-colors">
                    {template.name}
                  </h3>
                  <p className="text-[12px] text-muted/60">
                    {template.category}
                  </p>
                </div>
                </Card>
              </Link>
            ))}
          </div>

          <div className="text-center mt-8">
            <Link href="/signup">
              <Button variant="outline" className="h-9 rounded-lg text-[13px] px-6 border-border/60">
                Browse all templates
              </Button>
            </Link>
          </div>
        </div>
      </section>

      {/* FAQ */}
      <section id="faq" className="py-24 px-4 sm:px-6 lg:px-8">
        <div className="max-w-3xl mx-auto">
          <div className="text-center mb-16">
            <h2 className="text-3xl md:text-5xl font-semibold text-foreground mb-4 tracking-tight">
              Frequently asked questions
            </h2>
            <p className="text-lg text-muted/80">
              Everything you need to know about Zevform.
            </p>
          </div>

          <div className="space-y-3">
            <Accordion className="w-full" variant="surface">
              {faqs.map((faq, index) => (
                <Accordion.Item key={index}>
                  <Accordion.Heading>
                    <Accordion.Trigger>
                      {faq.question}
                      <Accordion.Indicator>
                        <IconChevronBottom className="h-4 w-4" />
                      </Accordion.Indicator>
                    </Accordion.Trigger>
                  </Accordion.Heading>
                  <Accordion.Panel>
                    <Accordion.Body>{faq.answer}</Accordion.Body>
                  </Accordion.Panel>
                </Accordion.Item>
              ))}
            </Accordion>
          </div>
        </div>
      </section>

      <SiteCTA />

      {/* Footer */}
      <Footer />

      {/* Video Modal */}
      {showVideo && (
        <div 
          className="fixed inset-0 z-50 bg-black/80 flex items-center justify-center p-4"
          onClick={() => setShowVideo(false)}
        >
          <div className="relative max-w-4xl w-full aspect-video bg-black rounded-2xl overflow-hidden">
            <button 
              className="absolute top-4 right-4 p-2 rounded-full bg-white/10 hover:bg-white/20 transition-colors z-10"
              onClick={() => setShowVideo(false)}
            >
              <IconCrossLarge className="h-6 w-6 text-white" />
            </button>
            <div className="w-full h-full flex items-center justify-center">
              <p className="text-white/60">Demo video coming soon</p>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}
