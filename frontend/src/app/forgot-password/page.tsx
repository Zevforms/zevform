'use client'

import { useState } from 'react'
import Link from 'next/link'
import Image from 'next/image'
import { auth } from '@/lib/api'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Card, CardContent, CardDescription, CardFooter, CardHeader, CardTitle } from '@/components/ui/card'
import { IconLoader, IconArrowLeft } from '@central-icons-react/round-outlined-radius-3-stroke-1.5'
import { toast } from '@heroui/react'

export default function ForgotPasswordPage() {
  const [email, setEmail] = useState('')
  const [isLoading, setIsLoading] = useState(false)
  const [emailSent, setEmailSent] = useState(false)

  const handleResetPassword = async (e: React.FormEvent) => {
    e.preventDefault()
    setIsLoading(true)

    try {
      await auth.forgotPassword(email)

      setEmailSent(true)
      toast.success('Check your email for the reset link')
    } catch (error: unknown) {
      const message = error instanceof Error ? error.message : 'Failed to send reset email'
      toast.danger(message)
    } finally {
      setIsLoading(false)
    }
  }

  if (emailSent) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-[#fafafa] dark:bg-background p-4">
        <Card className="w-full max-w-100 border-border/40 shadow-xs">
          <CardHeader className="space-y-1 text-center pb-4">
            <div className="flex justify-center mb-5">
              <Image src="/logo.svg" alt="Zevform" width={32} height={32} />
            </div>
            <CardTitle className="text-[22px] font-semibold tracking-tight">Check your email</CardTitle>
            <CardDescription className="text-[13px] text-muted/70">
              We&apos;ve sent a password reset link to <span className="font-medium text-foreground">{email}</span>
            </CardDescription>
          </CardHeader>
          <CardContent className="px-6">
            <p className="text-[13px] text-muted/60 text-center">
              Click the link in the email to reset your password. If you don&apos;t see it, check your spam folder.
            </p>
          </CardContent>
          <CardFooter className="flex flex-col gap-4 pt-2 pb-6">
            <Button
              variant="outline"
              className="w-full h-10 rounded-lg text-[13px] border-border/60"
              onClick={() => setEmailSent(false)}
            >
              Try a different email
            </Button>
            <Link href="/login" className="text-[13px] text-muted/60 hover:text-foreground transition-colors inline-flex items-center gap-1.5">
              <IconArrowLeft className="h-3.5 w-3.5" />
              Back to login
            </Link>
          </CardFooter>
        </Card>
      </div>
    )
  }

  return (
    <div className="min-h-screen flex items-center justify-center bg-[#fafafa] dark:bg-background p-4">
      <Card className="w-full max-w-100 border-border/40 shadow-xs">
        <CardHeader className="space-y-1 text-center pb-4">
          <div className="flex justify-center mb-5">
              <Image src="/logo.svg" alt="Zevform" width={32} height={32} />
          </div>
          <CardTitle className="text-[22px] font-semibold tracking-tight">Forgot password?</CardTitle>
          <CardDescription className="text-[13px] text-muted/70">
            Enter your email and we&apos;ll send you a reset link
          </CardDescription>
        </CardHeader>
        <form onSubmit={handleResetPassword}>
          <CardContent className="space-y-4 px-6 pb-6">
            <div className="space-y-2">
              <Label htmlFor="email" className="text-[13px]">Email</Label>
              <Input
                id="email"
                type="email"
                placeholder="you@example.com"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                required
                disabled={isLoading}
                className="h-10 rounded-lg text-[13px]"
              />
            </div>
          </CardContent>
          <CardFooter className="flex flex-col gap-4 pt-0 pb-6">
            <Button type="submit" className="w-full h-10 rounded-lg text-[13px]" disabled={isLoading}>
              {isLoading ? (
                <>
                  <IconLoader className="mr-2 h-4 w-4 animate-spin" />
                  Sending...
                </>
              ) : (
                'Send reset link'
              )}
            </Button>
            <Link href="/login" className="text-[13px] text-muted/60 hover:text-foreground transition-colors inline-flex items-center gap-1.5">
              <IconArrowLeft className="h-3.5 w-3.5" />
              Back to login
            </Link>
          </CardFooter>
        </form>
      </Card>
    </div>
  )
}
