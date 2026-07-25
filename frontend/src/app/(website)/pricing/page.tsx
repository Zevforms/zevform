'use client'

import { useState } from 'react'
import Link from 'next/link'
import { Button } from '@/components/ui/button'
import { Switch } from '@/components/ui/switch'
import { Badge } from '@/components/ui/badge'
import { Footer } from '@/components/website/footer'
import { SiteHeader } from '@/components/website/site-header'
import { SiteCTA } from '@/components/website/site-cta'
import { IconCheckmark1, IconCrown, IconSparkle, IconChevronBottom } from '@central-icons-react/round-outlined-radius-3-stroke-1.5'
import { Table } from '@heroui/react'
import { cn } from '@/lib/utils'
import { PLANS, FEATURE_GROUPS } from '@/lib/plans'

type PlanValue = boolean | string

const COMPARISON: { section: string; rows: { label: string; free: PlanValue; pro: PlanValue }[] }[] = [
  {
    section: 'Forms & Submissions',
    rows: [
      { label: 'Forms', free: 'Unlimited', pro: 'Unlimited' },
      { label: 'Submissions', free: 'Unlimited', pro: 'Unlimited' },
      { label: 'Partial submissions', free: false, pro: true },
      { label: 'File upload size', free: '10 MB', pro: 'Unlimited' },
    ],
  },
  {
    section: 'Customization',
    rows: [
      { label: 'Custom thank you page', free: true, pro: true },
      { label: 'Remove Zevform branding', free: false, pro: true },
      { label: 'Custom CSS', free: true, pro: true },
      { label: 'Custom domains', free: false, pro: true },
      { label: 'Custom OG image', free: false, pro: true },
    ],
  },
  {
    section: 'Integrations',
    rows: [
      { label: 'Google Sheets', free: true, pro: true },
      { label: 'Notion', free: true, pro: true },
      { label: 'Slack', free: true, pro: true },
      { label: 'Discord', free: true, pro: true },
      { label: 'Webhooks', free: true, pro: true },
      { label: 'Google Analytics / Meta Pixel', free: false, pro: true },
      { label: 'API access', free: false, pro: true },
    ],
  },
  {
    section: 'Notifications',
    rows: [
      { label: 'Self email notifications', free: true, pro: true },
      { label: 'Respondent emails', free: false, pro: true },
      { label: 'Custom email domains', free: false, pro: true },
    ],
  },
  {
    section: 'Security & Controls',
    rows: [
      { label: 'Password protection', free: true, pro: true },
      { label: 'Close forms on date/submissions', free: true, pro: true },
      { label: 'Prevent duplicate submissions', free: true, pro: true },
    ],
  },
  {
    section: 'Analytics',
    rows: [
      { label: 'Basic analytics', free: true, pro: true },
      { label: 'Advanced analytics', free: false, pro: true },
      { label: 'Drop-off analytics', free: false, pro: true },
    ],
  },
  {
    section: 'Collaboration',
    rows: [
      { label: 'Team members', free: '1', pro: 'Unlimited' },
      { label: 'Workspaces', free: false, pro: true },
      { label: 'Version history', free: false, pro: '30 days' },
    ],
  },
  {
    section: 'Support',
    rows: [
      { label: 'Email support', free: true, pro: true },
      { label: 'Priority support', free: false, pro: true },
    ],
  },
]

function PlanCell({ value }: { value: PlanValue }) {
  if (value === true) return <IconCheckmark1 className="w-4 h-4 text-green-500 mx-auto" />
  if (value === false) return <span className="text-muted">—</span>
  return <span className="text-xs sm:text-sm">{value}</span>
}

const faqs = [
  {
    question: "Is Zevform really free?",
    answer: "Yes! Zevform is free forever with unlimited forms and submissions. Upgrade only when you need advanced features like removing branding or custom domains."
  },
  {
    question: "Can I cancel anytime?",
    answer: "Absolutely. You can cancel your subscription at any time. Your account will remain active until the end of your billing period."
  },
  {
    question: "What payment methods do you accept?",
    answer: "We accept all major credit cards, debit cards, and various local payment methods through our payment provider."
  },
  {
    question: "How does the yearly plan work?",
    answer: "Pay yearly and get 2 months free. You'll be billed once per year instead of monthly, saving you money in the long run."
  }
]

export default function PricingPage() {
  const [billingCycle, setBillingCycle] = useState<'monthly' | 'yearly'>('yearly')
  const [openFaq, setOpenFaq] = useState<number | null>(null)

  return (
    <div className="min-h-screen bg-[#fafafa] dark:bg-background">
      <SiteHeader />

      {/* Upgrade Section */}
      <section className="pt-36 pb-20 px-4 sm:px-6 lg:px-8">
        <div className="max-w-7xl mx-auto">
          <div className="text-center mb-10">
            <h2 className="text-3xl font-semibold mb-3 tracking-tight">Do more with Zevform</h2>
            <p className="text-muted/80">
              Upgrade to access advanced features designed for growing teams and creators.
            </p>
          </div>

          {/* Billing Toggle */}
          <div className="flex justify-center mb-10">
            <div className="flex items-center gap-3 bg-default/50 rounded-full px-4 py-2">
              <span 
                className={cn(
                  "text-sm font-medium transition-colors cursor-pointer",
                  billingCycle === 'monthly' ? 'text-foreground' : 'text-muted'
                )} 
                onClick={() => setBillingCycle('monthly')}
              >
                Pay monthly
              </span>
              <Switch
                checked={billingCycle === 'yearly'}
                onCheckedChange={(checked) => setBillingCycle(checked ? 'yearly' : 'monthly')}
              />
              <span 
                className={cn(
                  "text-sm font-medium transition-colors cursor-pointer",
                  billingCycle === 'yearly' ? 'text-foreground' : 'text-muted'
                )} 
                onClick={() => setBillingCycle('yearly')}
              >
                Pay yearly
              </span>
              <Badge className={cn(
                "bg-green-100 text-green-700 dark:bg-green-900/30 dark:text-green-400 transition-opacity",
                billingCycle === 'yearly' ? 'opacity-100' : 'opacity-0'
              )}>
                2 months off
              </Badge>
            </div>
          </div>

          {/* Pricing Cards */}
          <div className="grid md:grid-cols-2 gap-6 max-w-3xl mx-auto">
            {/* Free Plan */}
            <div className="border border-border/40 rounded-2xl p-6 bg-white dark:bg-surface">
              <div className="mb-6">
                <h3 className="text-xl font-bold mb-1">Free</h3>
                <div className="flex items-baseline gap-1 mb-2">
                  <span className="text-3xl font-bold">$0</span>
                  <span className="text-muted">forever</span>
                </div>
                <p className="text-sm text-muted">
                  For individuals getting started
                </p>
              </div>

              <Link href="/signup">
                <Button variant="outline" className="w-full mb-6">
                  Get started free
                </Button>
              </Link>

              <div className="space-y-3">
                <p className="text-sm font-medium">Includes:</p>
                <div className="space-y-2">
                  {[
                    'Unlimited forms',
                    'Unlimited submissions',
                    'All question types',
                    'Basic integrations',
                    'Email notifications',
                  ].map((feature) => (
                    <div key={feature} className="flex items-center gap-2 text-sm">
                      <IconCheckmark1 className="w-4 h-4 text-green-500 shrink-0" />
                      <span>{feature}</span>
                    </div>
                  ))}
                </div>
              </div>
            </div>

            {/* Pro Plan */}
            <div className="relative border-2 border-accent rounded-2xl p-6 bg-white dark:bg-surface shadow-sm">
              <div className="absolute -top-3 left-1/2 -translate-x-1/2">
                <Badge className="bg-accent text-accent-foreground px-3">
                  <IconSparkle className="w-3.5 h-3.5 mr-1" />
                  Most Popular
                </Badge>
              </div>

              <div className="mb-6">
                <div className="flex items-center gap-2 mb-1">
                  <IconCrown className="w-5 h-5 text-accent" />
                  <h3 className="text-xl font-bold">Pro</h3>
                </div>
                <div className="flex items-baseline gap-1 mb-2">
                  <span className="text-3xl font-bold">
                    ${billingCycle === 'monthly' ? PLANS.pro.monthlyPrice : PLANS.pro.yearlyPrice}
                  </span>
                  <span className="text-muted">
                    {billingCycle === 'monthly' ? '/month' : '/year'}
                  </span>
                </div>
                <p className="text-sm text-muted">
                  For professionals and growing teams
                </p>
              </div>

              <Link href="/signup">
                <Button className="w-full mb-6">
                  Upgrade to Pro
                </Button>
              </Link>

              <div className="space-y-3">
                <p className="text-sm font-medium">Everything in Free, plus:</p>
                <div className="space-y-2">
                  {FEATURE_GROUPS.pro.features.slice(0, 12).map((feature) => (
                    <div key={feature} className="flex items-center gap-2 text-sm">
                      <IconCheckmark1 className="w-4 h-4 text-green-500 shrink-0" />
                      <span>{feature}</span>
                    </div>
                  ))}
                  {FEATURE_GROUPS.pro.features.length > 12 && (
                    <p className="text-xs text-muted pl-6">
                      +{FEATURE_GROUPS.pro.features.length - 12} more features
                    </p>
                  )}
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Feature Comparison Table */}
      <section className="pb-20 px-4 sm:px-6 lg:px-8">
        <div className="max-w-[1000px] mx-auto">
          <div className="text-center mb-10">
            <h2 className="text-2xl font-semibold mb-2 tracking-tight">Compare plans</h2>
            <p className="text-muted/80">See what&apos;s included in each plan</p>
          </div>
          
          <Table className="w-full">
            <Table.ScrollContainer>
              <Table.Content aria-label="Plan comparison">
                <Table.Header>
                  <Table.Column isRowHeader>Feature</Table.Column>
                  <Table.Column className="w-20 sm:w-32 text-center">Free</Table.Column>
                  <Table.Column className="w-20 sm:w-32 text-center">Pro</Table.Column>
                </Table.Header>
                <Table.Body>
                  {COMPARISON.flatMap((group) => [
                    <Table.Row key={group.section} id={group.section} className="bg-default/30">
                      <Table.Cell className="text-xs font-semibold text-muted uppercase tracking-wider">
                        {group.section}
                      </Table.Cell>
                      <Table.Cell> </Table.Cell>
                      <Table.Cell> </Table.Cell>
                    </Table.Row>,
                    ...group.rows.map((row) => (
                      <Table.Row key={`${group.section}-${row.label}`} id={`${group.section}-${row.label}`}>
                        <Table.Cell>{row.label}</Table.Cell>
                        <Table.Cell className="text-center"><PlanCell value={row.free} /></Table.Cell>
                        <Table.Cell className="text-center"><PlanCell value={row.pro} /></Table.Cell>
                      </Table.Row>
                    )),
                  ])}
                </Table.Body>
              </Table.Content>
            </Table.ScrollContainer>
          </Table>
        </div>
      </section>

      {/* FAQ Section */}
      <section className="pb-20 px-4 sm:px-6 lg:px-8">
        <div className="max-w-3xl mx-auto">
          <h2 className="text-2xl font-semibold text-center mb-10 tracking-tight">Questions & answers</h2>
          
          <div className="space-y-3">
            {faqs.map((faq, index) => (
              <div 
                key={index}
                className="border border-border/40 rounded-2xl overflow-hidden bg-white dark:bg-surface"
              >
                <button
                  className="w-full px-6 py-4 flex items-center justify-between text-left hover:bg-default/30 transition-colors"
                  onClick={() => setOpenFaq(openFaq === index ? null : index)}
                >
                  <span className="font-medium text-[15px] text-foreground">{faq.question}</span>
                  <IconChevronBottom 
                    className={cn(
                      "h-4 w-4 text-muted/50 transition-transform shrink-0 ml-4",
                      openFaq === index && "rotate-180"
                    )} 
                  />
                </button>
                {openFaq === index && (
                  <div className="px-6 pb-5">
                    <p className="text-[14px] text-muted/70 leading-relaxed">{faq.answer}</p>
                  </div>
                )}
              </div>
            ))}
          </div>
        </div>
      </section>

      <SiteCTA />

      {/* Footer */}
      <Footer />
    </div>
  )
}
