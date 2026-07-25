'use client'

import { useState } from 'react'
import Link from 'next/link'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Textarea } from '@/components/ui/textarea'
import { toast } from '@heroui/react'
import { IconCircleCheck, IconShield, IconPeople, IconLock, IconHeadphones, IconBuildings } from '@central-icons-react/round-outlined-radius-3-stroke-1.5'
import { SiteHeader } from '@/components/website/site-header'
import { Footer } from '@/components/website/footer'
import { SiteCTA } from '@/components/website/site-cta'
import { apiFetch } from '@/lib/api'

const enterpriseFeatures = [
  { icon: IconLock, title: 'SSO / SAML', description: 'Single sign-on with your identity provider' },
  { icon: IconShield, title: 'Audit Logs', description: 'Complete activity trail for compliance' },
  { icon: IconPeople, title: 'Unlimited Members', description: 'No per-seat pricing, ever' },
  { icon: IconHeadphones, title: 'Dedicated Support', description: 'Priority support with a dedicated manager' },
  { icon: IconBuildings, title: 'Custom SLA', description: 'Guaranteed uptime and response times' },
]

const teamSizes = ['1-10', '11-50', '51-200', '201-1000', '1000+']

export default function EnterprisePage() {
  const [isSubmitting, setIsSubmitting] = useState(false)
  const [isSubmitted, setIsSubmitted] = useState(false)
  const [formData, setFormData] = useState({
    name: '',
    email: '',
    company: '',
    teamSize: '',
    useCase: '',
  })

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    setIsSubmitting(true)

    try {
      const response = await apiFetch('/api/contact', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          name: formData.name,
          email: formData.email,
          subject: `Enterprise inquiry — ${formData.company} (${formData.teamSize})`,
          message: `Company: ${formData.company}\nTeam size: ${formData.teamSize}\n\nUse case:\n${formData.useCase}`,
        }),
      })

      if (!response.ok) {
        const data = await response.json()
        throw new Error(data.error || 'Failed to send')
      }

      setIsSubmitted(true)
      toast.success('Request received! We\'ll be in touch within 24 hours.')
    } catch (error) {
      toast.danger(error instanceof Error ? error.message : 'Failed to send')
    } finally {
      setIsSubmitting(false)
    }
  }

  return (
    <div className="min-h-screen bg-[#fafafa] dark:bg-background">
      <SiteHeader />

      <main className="pt-30 pb-20 px-4 sm:px-6 lg:px-8">
        <div className="max-w-7xl mx-auto">
          <div className="grid lg:grid-cols-2 gap-16">
            {/* Left — Features */}
            <div>
              <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-accent/10 text-accent text-[12px] font-medium mb-6">
                <IconBuildings className="w-3.5 h-3.5" />
                Enterprise
              </div>
              <h1 className="text-4xl md:text-5xl font-bold text-foreground mb-4 leading-[1.1]">
                Zevform for<br />your whole team
              </h1>
              <p className="text-lg text-muted mb-10">
                SSO, audit logs, dedicated support, and custom SLAs. 
                Built for organizations that need security and scale.
              </p>

              <div className="space-y-5">
                {enterpriseFeatures.map((feature) => (
                  <div key={feature.title} className="flex items-start gap-3">
                    <div className="h-9 w-9 rounded-lg bg-default flex items-center justify-center shrink-0">
                      <feature.icon className="h-4.5 w-4.5 text-foreground" />
                    </div>
                    <div>
                      <p className="font-medium text-[14px] text-foreground">{feature.title}</p>
                      <p className="text-[12px] text-muted">{feature.description}</p>
                    </div>
                  </div>
                ))}
              </div>
            </div>

            {/* Right — Form */}
            <div>
              {isSubmitted ? (
                <div className="border border-border/50 rounded-2xl bg-surface p-8 text-center">
                  <div className="inline-flex items-center justify-center w-14 h-14 rounded-full bg-green-100 dark:bg-green-900/30 mb-5">
                    <IconCircleCheck className="w-7 h-7 text-green-600 dark:text-green-400" />
                  </div>
                  <h2 className="text-xl font-semibold text-foreground mb-2">
                    Request received!
                  </h2>
                  <p className="text-[13px] text-muted mb-6">
                    Our enterprise team will reach out within 24 hours to schedule a call and set up your account.
                  </p>
                  <Link href="/">
                    <Button variant="ghost" size="sm">Back to home</Button>
                  </Link>
                </div>
              ) : (
                <form onSubmit={handleSubmit} className="border border-border/50 rounded-2xl bg-surface p-6 space-y-4">
                  <div>
                    <h2 className="font-semibold text-[16px]">Talk to sales</h2>
                    <p className="text-[12px] text-muted mt-0.5">
                      Fill out the form and we&apos;ll schedule a call.
                    </p>
                  </div>

                  <div className="space-y-2">
                    <Label htmlFor="name" className="text-[12px]">Full name</Label>
                    <Input
                      id="name"
                      placeholder="Jane Doe"
                      value={formData.name}
                      onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                      required
                      className="h-9 text-[13px]"
                    />
                  </div>

                  <div className="space-y-2">
                    <Label htmlFor="email" className="text-[12px]">Work email</Label>
                    <Input
                      id="email"
                      type="email"
                      placeholder="jane@company.com"
                      value={formData.email}
                      onChange={(e) => setFormData({ ...formData, email: e.target.value })}
                      required
                      className="h-9 text-[13px]"
                    />
                  </div>

                  <div className="space-y-2">
                    <Label htmlFor="company" className="text-[12px]">Company</Label>
                    <Input
                      id="company"
                      placeholder="Acme Inc."
                      value={formData.company}
                      onChange={(e) => setFormData({ ...formData, company: e.target.value })}
                      required
                      className="h-9 text-[13px]"
                    />
                  </div>

                  <div className="space-y-2">
                    <Label className="text-[12px]">Team size</Label>
                    <div className="flex flex-wrap gap-2">
                      {teamSizes.map((size) => (
                        <button
                          key={size}
                          type="button"
                          onClick={() => setFormData({ ...formData, teamSize: size })}
                          className={`px-3 py-1.5 rounded-lg border text-[12px] transition-colors ${
                            formData.teamSize === size
                              ? 'border-accent bg-accent/5 text-accent'
                              : 'border-border text-muted hover:border-border/80'
                          }`}
                        >
                          {size}
                        </button>
                      ))}
                    </div>
                  </div>

                  <div className="space-y-2">
                    <Label htmlFor="useCase" className="text-[12px]">How will you use Zevform?</Label>
                    <Textarea
                      id="useCase"
                      placeholder="Tell us about your team's needs..."
                      value={formData.useCase}
                      onChange={(e) => setFormData({ ...formData, useCase: e.target.value })}
                      rows={3}
                      className="text-[13px] resize-none"
                    />
                  </div>

                  <Button
                    type="submit"
                    className="w-full"
                    disabled={isSubmitting || !formData.name || !formData.email || !formData.company || !formData.teamSize}
                  >
                    {isSubmitting ? 'Sending...' : 'Contact Sales'}
                  </Button>

                  <p className="text-[11px] text-muted/60 text-center">
                    We&apos;ll respond within 24 hours. No spam, ever.
                  </p>
                </form>
              )}
            </div>
          </div>
        </div>
      </main>

      <SiteCTA />
      <Footer />
    </div>
  )
}
