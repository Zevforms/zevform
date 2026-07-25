import { SiteHeader } from '@/components/website/site-header'
import { Footer } from '@/components/website/footer'
import { SiteCTA } from '@/components/website/site-cta'
import { Card, Chip } from '@heroui/react'

const values = [
  {
    title: 'Craft over clutter',
    description:
      'Every pixel, every animation, every question flow is deliberate. A form is often the first interaction someone has with your brand, and it should feel like it.',
  },
  {
    title: 'AI that does the work',
    description:
      'You describe, Zevform builds. No drag-and-drop gymnastics, no 40-field settings panels. The tool should disappear so your ideas can ship.',
  },
  {
    title: 'Built for what comes next',
    description:
      'Humans fill forms today; agents will fill them tomorrow. Zevform is designed API-first so both are first-class citizens.',
  },
  {
    title: 'Your data is yours',
    description:
      'Encrypted in transit and at rest. Never sold, never mined, never used to train anything. We are the infrastructure, not the landlord.',
  },
]

const milestones = [
  { period: 'The itch', text: 'After years of wrestling clunky form builders for every launch, survey, and waitlist, Venkat kept asking the same question: why does collecting answers still feel like paperwork?' },
  { period: 'The bet', text: 'LLMs changed what software can do. The bet: a form builder where you type one sentence and get a finished, on-brand, publishable form in seconds, not afternoons.' },
  { period: 'The build', text: 'Zevform was built end-to-end as an AI-first product: prompt-to-form generation, smart analytics that explain themselves, and an agentic API from day one.' },
  { period: 'Today', text: 'Zevform is in beta and growing every week, powering surveys, lead capture, registrations, and feedback loops for teams who care about how things feel.' },
]

export default function AboutPage() {
  return (
    <div className="min-h-screen bg-[#fafafa] dark:bg-background">
      <SiteHeader />

      <main className="pt-32 pb-24 px-4 sm:px-6 lg:px-8">
        <div className="max-w-7xl mx-auto">
          {/* Hero */}
          <div className="max-w-3xl mx-auto text-center mb-20">
            <Chip size="sm" className="mb-6">Our story</Chip>
            <h1 className="text-4xl sm:text-5xl lg:text-6xl font-semibold text-foreground tracking-tight leading-[1.08] mb-6">
              Forms shouldn&apos;t feel like paperwork.
            </h1>
            <p className="text-lg sm:text-xl text-muted leading-relaxed">
              Zevform exists because the humble form, the front door of every product,
              event, and idea, deserved to be rebuilt for the AI era.
            </p>
          </div>

          {/* Founder letter */}
          <Card className="max-w-2xl mx-auto rounded-3xl p-8 sm:p-12 mb-20">
            <p className="text-sm font-semibold uppercase tracking-widest text-muted mb-6">A note from the founder</p>
            <div className="space-y-5 text-[15px] leading-relaxed text-foreground/90">
              <p>
                I&apos;ve probably built a thousand forms in my life. Signup forms, feedback forms,
                waitlists, surveys, job applications. And every single time, the tool got in the way.
                It was too complicated, too ugly, or too expensive.
              </p>
              <p>
                The moment AI could genuinely understand what we mean, I knew the entire category
                had to be rethought. Not a form builder with an AI button bolted on, but an AI-first
                product where describing the form <em>is</em> building the form.
              </p>
              <p>
                That&apos;s Zevform. You write one sentence, and a polished, on-brand form appears.
                Analytics tell you what actually matters instead of drowning you in charts.
                And because the next generation of software will be used by agents as much as
                humans, everything you can do in the app you can do through the API.
              </p>
              <p>
                We&apos;re just getting started, and it&apos;s still early. That&apos;s the fun part.
                If you believe forms can be delightful, come build with us.
              </p>
            </div>
          </Card>

          {/* Journey */}
          <div className="max-w-3xl mx-auto mb-24">
            <h2 className="text-2xl sm:text-3xl font-semibold text-foreground tracking-tight text-center mb-12">
              How we got here
            </h2>
            <div className="space-y-0">
              {milestones.map((m, i) => (
                <div key={m.period} className="relative flex gap-6 pb-10 last:pb-0">
                  {/* Timeline line */}
                  {i < milestones.length - 1 && (
                    <div className="absolute left-[7px] top-5 bottom-0 w-px bg-border" />
                  )}
                  <div className="h-3.5 w-3.5 rounded-full border-2 border-foreground bg-background shrink-0 mt-1.5" />
                  <div>
                    <p className="text-sm font-semibold text-foreground mb-1">{m.period}</p>
                    <p className="text-[15px] text-muted leading-relaxed">{m.text}</p>
                  </div>
                </div>
              ))}
            </div>
          </div>

          {/* Values */}
          <div className="mb-8">
            <h2 className="text-2xl sm:text-3xl font-semibold text-foreground tracking-tight text-center mb-12">
              What we believe
            </h2>
            <div className="grid sm:grid-cols-2 gap-5 max-w-4xl mx-auto">
              {values.map((value) => (
                <Card key={value.title} className="rounded-2xl p-7">
                  <h3 className="text-[15px] font-semibold text-foreground mb-2">{value.title}</h3>
                  <p className="text-[13px] text-muted leading-relaxed">{value.description}</p>
                </Card>
              ))}
            </div>
          </div>

          {/* Contact */}
          <p className="text-center text-[15px] text-muted">
            Want to say hello?{' '}
            <a href="mailto:support@zevform.com" className="text-foreground font-medium hover:underline">
              support@zevform.com
            </a>
          </p>
        </div>
      </main>

      <SiteCTA />
      <Footer />
    </div>
  )
}
