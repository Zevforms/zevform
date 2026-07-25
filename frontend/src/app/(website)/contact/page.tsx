'use client'

import { useState } from 'react'
import Link from 'next/link'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Textarea } from '@/components/ui/textarea'
import { toast } from '@heroui/react'
import { IconCircleCheck } from '@central-icons-react/round-outlined-radius-3-stroke-1.5'
import { SiteHeader } from '@/components/website/site-header'
import { Footer } from '@/components/website/footer'
import { SiteCTA } from '@/components/website/site-cta'
import { apiFetch } from '@/lib/api'

export default function ContactPage() {
  const [isSubmitting, setIsSubmitting] = useState(false)
  const [isSubmitted, setIsSubmitted] = useState(false)
  const [formData, setFormData] = useState({
    name: '',
    email: '',
    subject: '',
    message: '',
  })

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    setIsSubmitting(true)

    try {
      const response = await apiFetch('/api/contact', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(formData),
      })

      const data = await response.json()

      if (!response.ok) {
        throw new Error(data.error || 'Failed to send message')
      }

      setIsSubmitted(true)
      toast.success('Message sent successfully!')
    } catch (error) {
      toast.danger(error instanceof Error ? error.message : 'Failed to send message')
    } finally {
      setIsSubmitting(false)
    }
  }

  return (
    <div className="min-h-screen bg-[#fafafa] dark:bg-background">
      <SiteHeader />

      {/* Content */}
      <main className="pt-32 pb-20 px-4 sm:px-6 lg:px-8">
        <div className="max-w-[600px] mx-auto">
          {/* Hero */}
          <div className="text-center mb-12">
            <h1 className="text-4xl md:text-5xl font-semibold tracking-tight text-foreground mb-4">
              Contact Us
            </h1>
            <p className="text-muted/80 text-lg">
              Have a question, feedback, or need help? We&apos;d love to hear from you. 
              Our team typically responds within 24 hours.
            </p>
          </div>

          {isSubmitted ? (
            /* Success State */
            <div className="text-center py-16">
              <div className="inline-flex items-center justify-center w-14 h-14 rounded-2xl bg-emerald-50 dark:bg-emerald-900/20 mb-6">
                <IconCircleCheck className="w-7 h-7 text-emerald-600 dark:text-emerald-400" />
              </div>
              <h2 className="text-xl font-semibold tracking-tight text-foreground mb-4">
                Message Sent!
              </h2>
              <p className="text-muted/80 mb-8 max-w-md mx-auto text-[14px]">
                Thank you for reaching out. We&apos;ve received your message and will 
                get back to you at <strong>{formData.email}</strong> as soon as possible.
              </p>
              <Button onClick={() => setIsSubmitted(false)} variant="outline" className="h-9 rounded-lg text-[13px]">
                Send Another Message
              </Button>
            </div>
          ) : (
            /* Contact Form */
            <div className="space-y-8">
              {/* Form */}
              <form onSubmit={handleSubmit} className="space-y-6">
                <div className="space-y-2">
                  <Label htmlFor="name">Name</Label>
                  <Input
                    id="name"
                    placeholder="Your name"
                    value={formData.name}
                    onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                    required
                  />
                </div>

                <div className="space-y-2">
                  <Label htmlFor="email">Email</Label>
                  <Input
                    id="email"
                    type="email"
                    placeholder="you@example.com"
                    value={formData.email}
                    onChange={(e) => setFormData({ ...formData, email: e.target.value })}
                    required
                  />
                </div>

                <div className="space-y-2">
                  <Label htmlFor="subject">Subject</Label>
                  <Input
                    id="subject"
                    placeholder="How can we help?"
                    value={formData.subject}
                    onChange={(e) => setFormData({ ...formData, subject: e.target.value })}
                    required
                  />
                </div>

                <div className="space-y-2">
                  <Label htmlFor="message">Message</Label>
                  <Textarea
                    id="message"
                    placeholder="Tell us more about your question or feedback..."
                    rows={6}
                    value={formData.message}
                    onChange={(e) => setFormData({ ...formData, message: e.target.value })}
                    required
                  />
                </div>

                <Button type="submit" className="w-full h-10 rounded-xl text-[13px] bg-foreground text-background hover:bg-foreground/90" disabled={isSubmitting}>
                  {isSubmitting ? 'Sending...' : 'Send Message'}
                </Button>

                <p className="text-center text-[13px] text-muted/70">
                  By submitting this form, you agree to our{' '}
                  <Link href="/privacy" className="text-accent hover:underline">Privacy Policy</Link>.
                </p>
              </form>
            </div>
          )}
        </div>
      </main>

      <SiteCTA />
      <Footer />
    </div>
  )
}
