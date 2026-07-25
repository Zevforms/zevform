'use client'

import {
  IconBrain,
  IconChart1,
  IconCheckmark1,
  IconCode,
  IconFileText,
  IconGlobe,
  IconSettingsGear1,
  IconEmail1,
} from '@central-icons-react/round-outlined-radius-3-stroke-1.5'
import {
  Avatar,
  Button,
  Card,
  Chip,
  InputGroup,
  Label as HeroLabel,
  ProgressBar,
  Separator,
  Surface,
  Switch,
  TextField,
} from '@heroui/react'
import { cn } from '@/lib/utils'

/* ── Mini mockups (pure HeroUI, non-interactive) ────────────────────────── */

function MockFrame({ children, className }: { children: React.ReactNode; className?: string }) {
  return (
    <Surface
      variant="secondary"
      className={cn(
        'pointer-events-none select-none mt-5 flex-1 rounded-xl border border-border/50 bg-[#f4f3f1] p-3.5 overflow-hidden dark:bg-[#242424]',
        className
      )}
    >
      {children}
    </Surface>
  )
}

function LeadsMock() {
  const rows = [
    ['Ava Morgan', 'Northstar', 'Today, 10:42 AM'],
    ['Noah Williams', 'Frame Labs', 'Today, 9:18 AM'],
    ['Mia Chen', 'Parallel', 'Yesterday, 4:36 PM'],
  ]
  return (
    <MockFrame>
      <div className="flex items-center gap-2 mb-3">
        <Chip size="sm" color="success">Live</Chip>
        <Chip size="sm">1,248 responses</Chip>
        <Chip size="sm" className="ml-auto hidden sm:inline-flex">+24% this week</Chip>
      </div>
      <Card className="rounded-lg p-0">
        {rows.map(([name, company, time], index) => (
          <div key={name}>
            {index > 0 && <Separator />}
            <div className="flex items-center gap-3 px-3 py-2">
              <Avatar size="sm" className="h-6 w-6 shrink-0">
                <Avatar.Fallback className="text-[9px] font-semibold">
                  {name.split(' ').map((n) => n[0]).join('')}
                </Avatar.Fallback>
              </Avatar>
              <div className="min-w-0">
                <p className="truncate text-[11px] font-medium">{name}</p>
                <p className="truncate text-[9px] text-muted">{company}</p>
              </div>
              <span className="ml-auto shrink-0 text-[9px] text-muted">{time}</span>
            </div>
          </div>
        ))}
      </Card>
    </MockFrame>
  )
}

function FeedbackMock() {
  return (
    <MockFrame>
      <div className="flex items-center gap-2">
        <IconBrain className="h-3.5 w-3.5" />
        <p className="text-[11px] font-semibold">AI insights</p>
        <Chip size="sm" color="accent" variant="soft" className="ml-auto">Updated now</Chip>
      </div>
      <Separator className="my-3" />
      <p className="text-[10px] leading-relaxed text-foreground/75">
        Customers praise the simple builder and fast publishing. Templates are the top request.
      </p>
      <div className="mt-3 flex flex-wrap gap-1.5">
        {['Easy setup', 'Fast publishing', 'Templates'].map((tag) => (
          <Chip key={tag} size="sm">{tag}</Chip>
        ))}
      </div>
    </MockFrame>
  )
}

function EventsMock() {
  return (
    <MockFrame>
      <div className="flex items-center gap-2">
        <IconGlobe className="h-3.5 w-3.5" />
        <p className="text-[11px] font-semibold">Share form</p>
        <Chip size="sm" color="success" className="ml-auto">386 registered</Chip>
      </div>
      <TextField isReadOnly aria-label="Form link" className="mt-3 w-full">
        <InputGroup className="h-8 rounded-lg">
          <InputGroup.Input
            className="text-[9px] text-muted"
            defaultValue="zevform.com/f/sessions"
          />
          <InputGroup.Suffix>
            <Button size="sm" className="h-6 rounded-md px-2 text-[9px] bg-foreground text-background border-none">
              Copy
            </Button>
          </InputGroup.Suffix>
        </InputGroup>
      </TextField>
      <Card className="mt-2.5 flex-row items-center justify-between rounded-lg px-3 py-2">
        <HeroLabel className="text-[10px] font-normal">Accept responses</HeroLabel>
        <Switch defaultSelected size="sm" aria-label="Accept responses" />
      </Card>
    </MockFrame>
  )
}

function HiringMock() {
  const steps = ['Welcome screen', 'Portfolio link', 'Why this role?', 'Resume upload']
  return (
    <MockFrame>
      <div className="flex items-center gap-2 mb-3">
        <IconSettingsGear1 className="h-3.5 w-3.5" />
        <p className="text-[11px] font-semibold">Application builder</p>
      </div>
      <div className="space-y-1.5">
        {steps.map((step, index) =>
          index === 1 ? (
            <Card key={step} className="flex-row items-center gap-2 rounded-lg px-2.5 py-1.5 text-[10px] font-medium">
              <Chip size="sm" className="h-4.5 min-w-4.5 px-0 justify-center text-[8px] font-semibold">
                {index + 1}
              </Chip>
              {step}
            </Card>
          ) : (
            <div key={step} className="flex items-center gap-2 rounded-lg px-2.5 py-1.5 text-[10px] text-muted">
              <Chip size="sm" className="h-4.5 min-w-4.5 px-0 justify-center text-[8px] font-semibold">
                {index + 1}
              </Chip>
              {step}
            </div>
          )
        )}
      </div>
    </MockFrame>
  )
}

function ResearchMock() {
  const funnel: [string, number][] = [['Views', 100], ['Started', 91], ['Completed', 81]]
  return (
    <MockFrame>
      <div className="flex items-center gap-2 mb-3">
        <IconChart1 className="h-3.5 w-3.5" />
        <p className="text-[11px] font-semibold">Response funnel</p>
        <Chip size="sm" color="accent" variant="soft" className="ml-auto">81% completion</Chip>
      </div>
      {funnel.map(([label, value]) => (
        <ProgressBar key={label} aria-label={label} value={value} size="sm" className="mt-2.5 w-full gap-1">
          <div className="flex w-full justify-between">
            <HeroLabel className="text-[9px] font-normal">{label}</HeroLabel>
            <ProgressBar.Output className="text-[9px] text-muted" />
          </div>
          <ProgressBar.Track className="h-1.5">
            <ProgressBar.Fill className="bg-foreground" />
          </ProgressBar.Track>
        </ProgressBar>
      ))}
    </MockFrame>
  )
}

function AgentsMock() {
  return (
    <MockFrame className="bg-[#18181b] border-white/10">
      <div className="flex items-center gap-2">
        <Chip size="sm" className="bg-white/10 text-white/80 border-none">POST /v1/responses</Chip>
        <Chip size="sm" color="success" className="ml-auto">200 OK · 842ms</Chip>
      </div>
      <div className="mt-3 font-mono text-[10px] leading-5 text-white/70">
        <p>{'{'}</p>
        <p className="pl-4">&quot;id&quot;: <span className="text-[#9ece6a]">&quot;resp_8f3k2m&quot;</span>,</p>
        <p className="pl-4">&quot;form&quot;: <span className="text-[#9ece6a]">&quot;agent_intake&quot;</span>,</p>
        <p className="pl-4">&quot;status&quot;: <span className="text-[#9ece6a]">&quot;completed&quot;</span></p>
        <p>{'}'}</p>
      </div>
      <Separator className="my-3 bg-white/10" />
      <div className="flex flex-wrap gap-1.5">
        {['Payload validated', 'Response stored', 'Webhook delivered'].map((step) => (
          <Chip key={step} size="sm" className="bg-white/10 text-white/70 border-none gap-1">
            <IconCheckmark1 className="h-2.5 w-2.5 text-[#9ece6a]" />
            {step}
          </Chip>
        ))}
      </div>
    </MockFrame>
  )
}

/* ── Bento grid ─────────────────────────────────────────────────────────── */

const bentoCards = [
  {
    id: 'leads',
    icon: IconEmail1,
    title: 'Lead capture',
    description: 'Capture qualified leads with branded forms and get notified instantly over email, Slack, or webhooks.',
    mockup: <LeadsMock />,
  },
  {
    id: 'feedback',
    icon: IconBrain,
    title: 'Customer feedback',
    description: 'Spot recurring themes and understand what your customers need next.',
    mockup: <FeedbackMock />,
  },
  {
    id: 'events',
    icon: IconGlobe,
    title: 'Event registration',
    description: 'Share a link or embed anywhere, then close the form when you are full.',
    mockup: <EventsMock />,
  },
  {
    id: 'hiring',
    icon: IconFileText,
    title: 'Job applications',
    description: 'Create role-specific applications with a clear review process.',
    mockup: <HiringMock />,
  },
  {
    id: 'agents',
    icon: IconCode,
    title: 'Agent intake',
    description: 'Let AI agents create forms and submit validated, structured responses through the Zevform API.',
    mockup: <AgentsMock />,
  },
  {
    id: 'research',
    icon: IconChart1,
    title: 'Product research',
    description: 'Turn participant responses into evidence your team can act on.',
    mockup: <ResearchMock />,
  },
]

export function AIEraShowcase() {
  return (
    <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-3">
      {bentoCards.map((card) => (
        <Card
          key={card.id}
          className="group flex h-full flex-col rounded-2xl p-6 shadow-none border border-border/50 hover:border-border hover:-translate-y-0.5 transition-all duration-300"
        >
          <Card.Header className="flex-row items-center gap-2.5 p-0">
            <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-default/60 border border-border/40 group-hover:bg-foreground/5 transition-colors">
              <card.icon className="h-4 w-4 text-foreground/70" />
            </span>
            <Card.Title className="text-[15px] font-semibold text-foreground">{card.title}</Card.Title>
          </Card.Header>
          <Card.Description className="mt-2 text-[13px] leading-relaxed text-muted">
            {card.description}
          </Card.Description>
          {card.mockup}
        </Card>
      ))}
    </div>
  )
}
