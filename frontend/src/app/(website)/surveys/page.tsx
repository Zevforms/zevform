'use client'

import Link from 'next/link'
import { SiteHeader } from '@/components/website/site-header'
import { Footer } from '@/components/website/footer'
import { SiteCTA } from '@/components/website/site-cta'
import { Button } from '@/components/ui/button'
import { Accordion, Card, Chip } from '@heroui/react'
import { IconChevronBottom, IconSparkle, IconShield, IconLineChart1, IconColorPalette, IconGlobe, IconBolt } from '@central-icons-react/round-outlined-radius-3-stroke-1.5'

const useCases = [
  {
    title: 'For gauging customer satisfaction',
    description:
      'Learn how to keep your customers happy with NPS and rating question types that let them share their experience effortlessly.',
    prompt: 'An NPS survey with a 0-10 score and a follow-up question',
  },
  {
    title: 'For doing market research',
    description:
      'Validate your next big idea with question types that let your target audience share their thoughts, habits, and preferences.',
    prompt: 'A market research survey about coffee-drinking habits',
  },
  {
    title: 'For getting product feedback',
    description:
      'Hear what people think about your product so you can keep improving it, with ratings, rankings, and open-ended questions.',
    prompt: 'A product feedback survey with rating and comments',
  },
]

const capabilities = [
  {
    icon: IconSparkle,
    title: 'Describe it, get a survey',
    description:
      'Type one sentence and the AI builds a complete, polished survey with the right question types. No drag-and-drop needed.',
  },
  {
    icon: IconColorPalette,
    title: 'On-brand at every level',
    description:
      'Themes, 100+ fonts, colors, backgrounds, and button styles. Your survey looks like your brand, not ours.',
  },
  {
    icon: IconLineChart1,
    title: 'Insights, not just charts',
    description:
      'Completion rates, drop-offs, and trends, with AI surfacing what actually matters in your responses.',
  },
  {
    icon: IconShield,
    title: 'Private by default',
    description:
      'Encrypted in transit and at rest. GDPR-ready. Your data is yours, and we never sell it.',
  },
  {
    icon: IconGlobe,
    title: 'Your own domain',
    description:
      'Host surveys on your domain for an experience that feels 100% yours, with SSL handled automatically.',
  },
  {
    icon: IconBolt,
    title: 'Answers flow everywhere',
    description:
      'Google Sheets, Notion, Slack, Discord, and webhooks. Responses land where your team already works.',
  },
]

const steps = [
  {
    number: '1',
    title: 'Build',
    description:
      'Describe your survey in plain English and AI generates it in seconds. Fine-tune questions, logic, and branding to match your needs.',
  },
  {
    number: '2',
    title: 'Share',
    description:
      'Get a link to share anywhere, embed it in your site, or host it on your own domain for a fully branded experience.',
  },
  {
    number: '3',
    title: 'Learn',
    description:
      'Watch responses roll in with real-time analytics, AI insights, and drop-off analysis so you know exactly what to improve.',
  },
]

const faqs = [
  {
    question: 'What makes Zevform different from other survey makers?',
    answer:
      'Zevform is AI-first. Instead of dragging blocks around, you describe your survey in plain English and get a finished, on-brand survey in seconds. Analytics come with AI insights built in, and everything you can do in the app is available through the API for agents and automations.',
  },
  {
    question: 'What types of surveys can I build?',
    answer:
      'Customer satisfaction and NPS surveys, market research studies, product feedback, employee surveys, event feedback, and more. Start from a template or a single prompt and customize from there.',
  },
  {
    question: 'Can I add logic and branching to my surveys?',
    answer:
      'Yes. Show or hide questions based on previous answers, and use answer piping to reference earlier answers in later questions for a conversational feel.',
  },
  {
    question: 'Can I brand my surveys?',
    answer:
      'Fully. Themes, 100+ Google Fonts, custom colors, backgrounds, and button styles, plus custom domains so the entire experience lives on your URL.',
  },
  {
    question: 'What analytics do I get?',
    answer:
      'Real-time response tracking, completion rates, drop-off analysis, and trends, plus AI-powered insights that summarize what your respondents are actually telling you.',
  },
  {
    question: 'Are my surveys secure?',
    answer:
      'Data is encrypted in transit and at rest, with GDPR-ready infrastructure. Your forms and responses belong to you, and we never sell your data.',
  },
]

export default function SurveysPage() {
  return (
    <div className="min-h-screen bg-[#fafafa] dark:bg-background">
      <SiteHeader />

      {/* Hero */}
      <section className="pt-32 sm:pt-40 pb-16 px-4 sm:px-6 lg:px-8 bg-white dark:bg-background">
        <div className="max-w-7xl mx-auto">
          <div className="max-w-3xl">
            <Chip size="sm" className="mb-5">Surveys</Chip>
            <h1 className="text-4xl sm:text-5xl lg:text-6xl font-semibold text-foreground tracking-tight leading-[1.08] mb-6">
              An intuitive survey maker that delivers actionable insights
            </h1>
            <p className="text-lg text-muted leading-relaxed mb-8 max-w-2xl">
              Get more data with beautifully branded, conversational surveys. Want to know if
              you have product-market fit? If your customers love your product? Describe the
              survey you need and AI builds it in seconds.
            </p>
            <div className="flex flex-wrap items-center gap-3">
              <Link href="/signup">
                <Button className="h-9 rounded-xl px-4 text-[13px] bg-foreground text-background hover:bg-foreground/90">
                  Create a survey
                </Button>
              </Link>
              <Link href="/templates">
                <Button variant="outline" className="h-9 rounded-xl px-4 text-[13px] border-border">
                  Browse templates
                </Button>
              </Link>
            </div>
          </div>
        </div>
      </section>

      {/* Use cases */}
      <section className="py-24 px-4 sm:px-6 lg:px-8">
        <div className="max-w-7xl mx-auto">
          <div className="text-center mb-16">
            <h2 className="text-3xl md:text-5xl font-semibold text-foreground mb-4 tracking-tight">
              Gather every type of data
            </h2>
            <p className="text-lg text-muted/80 max-w-2xl mx-auto">
              Whatever you need to learn, there is a survey for it. Start with one prompt.
            </p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
            {useCases.map((useCase) => (
              <Card key={useCase.title} className="rounded-2xl p-7 flex flex-col">
                <h3 className="text-[15px] font-semibold text-foreground mb-2">{useCase.title}</h3>
                <p className="text-[13px] text-muted leading-relaxed mb-5 flex-1">{useCase.description}</p>
                <div className="rounded-xl border border-border bg-default/30 px-3 py-2.5 pointer-events-none select-none">
                  <p className="text-[10px] font-medium uppercase tracking-widest text-muted mb-1">Try this prompt</p>
                  <p className="text-xs text-foreground">&ldquo;{useCase.prompt}&rdquo;</p>
                </div>
              </Card>
            ))}
          </div>
        </div>
      </section>

      {/* Capabilities */}
      <section className="py-24 px-4 sm:px-6 lg:px-8 bg-white dark:bg-surface/40">
        <div className="max-w-7xl mx-auto">
          <div className="text-center mb-16">
            <h2 className="text-3xl md:text-5xl font-semibold text-foreground mb-4 tracking-tight">
              Everything a survey needs, built in
            </h2>
            <p className="text-lg text-muted/80 max-w-2xl mx-auto">
              Design, branding, logic, analytics, and integrations, without a single line of code.
            </p>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5">
            {capabilities.map((cap) => (
              <Card key={cap.title} className="rounded-2xl p-7">
                <div className="h-9 w-9 rounded-xl bg-default/60 border border-border/40 flex items-center justify-center mb-4">
                  <cap.icon className="h-4 w-4 text-foreground/70" />
                </div>
                <h3 className="text-[15px] font-semibold text-foreground mb-2">{cap.title}</h3>
                <p className="text-[13px] text-muted leading-relaxed">{cap.description}</p>
              </Card>
            ))}
          </div>
        </div>
      </section>

      {/* How it works */}
      <section className="py-24 px-4 sm:px-6 lg:px-8">
        <div className="max-w-7xl mx-auto">
          <div className="text-center mb-16">
            <h2 className="text-3xl md:text-5xl font-semibold text-foreground mb-4 tracking-tight">
              Create a survey in minutes
            </h2>
            <p className="text-lg text-muted/80 max-w-2xl mx-auto">
              From idea to insights in three steps.
            </p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
            {steps.map((step) => (
              <Card key={step.number} className="rounded-2xl p-7">
                <div className="h-8 w-8 rounded-lg bg-foreground text-background flex items-center justify-center text-sm font-semibold mb-4">
                  {step.number}
                </div>
                <h3 className="text-[15px] font-semibold text-foreground mb-2">{step.title}</h3>
                <p className="text-[13px] text-muted leading-relaxed">{step.description}</p>
              </Card>
            ))}
          </div>
        </div>
      </section>

      {/* FAQ */}
      <section className="py-24 px-4 sm:px-6 lg:px-8 bg-white dark:bg-surface/40">
        <div className="max-w-3xl mx-auto">
          <div className="text-center mb-16">
            <h2 className="text-3xl md:text-5xl font-semibold text-foreground mb-4 tracking-tight">
              Surveys FAQs
            </h2>
            <p className="text-lg text-muted/80">
              Everything you need to know about building surveys with Zevform.
            </p>
          </div>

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
      </section>

      <SiteCTA />
      <Footer />
    </div>
  )
}
