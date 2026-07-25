import {
  IconChart1,
  IconColorPalette,
  IconCursorAi,
} from '@central-icons-react/round-outlined-radius-3-stroke-1.5'
import { Card } from '@heroui/react'

const steps = [
  {
    icon: IconCursorAi,
    title: 'Describe the form you need',
    description: 'Tell ZevForm what you want to collect and who the form is for. A clear first draft is ready in seconds.',
  },
  {
    icon: IconColorPalette,
    title: 'Shape every question and path',
    description: 'Edit fields, add branching logic, and match the form to your brand. Every detail stays easy to change.',
  },
  {
    icon: IconChart1,
    title: 'Publish, learn, and take action',
    description: 'Share a link, embed the form, or connect it through the API. Responses arrive in one organized workspace.',
  },
] as const

export function HowItWorks() {
  return (
    <section id="how-it-works" className="px-4 py-24 sm:px-6 lg:px-8">
      <div className="mx-auto max-w-7xl">
        <div className="mb-16 text-center">
          <h2 className="text-3xl font-semibold text-foreground md:text-5xl">How ZevForm works</h2>
          <p className="mx-auto mt-4 max-w-2xl text-base leading-relaxed text-muted/80 sm:text-lg">
            Go from an idea to a useful response workflow without slowing down to configure every detail first.
          </p>
        </div>

        <div className="grid grid-cols-1 gap-5 md:grid-cols-3">
          {steps.map((step) => (
            <Card
              key={step.title}
              className="flex h-full flex-col rounded-2xl border border-border/50 p-6 shadow-none"
            >
              <span className="flex h-9 w-9 items-center justify-center rounded-lg bg-foreground text-background">
                <step.icon className="h-4 w-4" />
              </span>
              <h3 className="mt-5 text-lg font-semibold text-foreground">{step.title}</h3>
              <p className="mt-2 text-sm leading-relaxed text-muted">{step.description}</p>
            </Card>
          ))}
        </div>
      </div>
    </section>
  )
}
