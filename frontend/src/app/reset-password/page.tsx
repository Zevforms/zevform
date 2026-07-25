'use client'

import { useState, useEffect, Suspense } from 'react'
import { useRouter, useSearchParams } from 'next/navigation'
import Link from 'next/link'
import Image from 'next/image'
import { auth } from '@/lib/api'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Card, CardContent, CardDescription, CardFooter, CardHeader, CardTitle } from '@/components/ui/card'
import { IconLoader, IconArrowLeft, IconCircleCheck } from '@central-icons-react/round-outlined-radius-3-stroke-1.5'
import { toast } from '@heroui/react'

export default function ResetPasswordPage() {
  return (
    <Suspense fallback={<div className="min-h-screen flex items-center justify-center"><IconLoader className="animate-spin" size={24} /></div>}>
      <ResetPasswordContent />
    </Suspense>
  )
}

function ResetPasswordContent() {
  const [password, setPassword] = useState('')
  const [confirmPassword, setConfirmPassword] = useState('')
  const [isLoading, setIsLoading] = useState(false)
  const [isSuccess, setIsSuccess] = useState(false)
  const [isValidSession, setIsValidSession] = useState<boolean | null>(null)
  const router = useRouter()
  const searchParams = useSearchParams()
  const token = searchParams.get('token')

  useEffect(() => {
    // Check if we have a valid token from the reset link
    setIsValidSession(!!token)
  }, [token])

  const handleResetPassword = async (e: React.FormEvent) => {
    e.preventDefault()
    
    if (password !== confirmPassword) {
      toast.danger('Passwords do not match')
      return
    }

    if (password.length < 6) {
      toast.danger('Password must be at least 6 characters')
      return
    }

    setIsLoading(true)

    try {
      await auth.resetPassword(token!, password)

      setIsSuccess(true)
      toast.success('Password updated successfully!')
      
      // Redirect to login after 2 seconds
      setTimeout(() => {
        router.push('/login')
      }, 2000)
    } catch (error: unknown) {
      const message = error instanceof Error ? error.message : 'Failed to reset password'
      toast.danger(message)
    } finally {
      setIsLoading(false)
    }
  }

  // Loading state while checking session
  if (isValidSession === null) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-[#fafafa] dark:bg-background p-4">
        <IconLoader className="h-5 w-5 animate-spin text-muted/50" />
      </div>
    )
  }

  // Invalid or expired session
  if (!isValidSession) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-[#fafafa] dark:bg-background p-4">
        <Card className="w-full max-w-100 border-border/40 shadow-xs">
          <CardHeader className="space-y-1 text-center pb-4">
            <div className="flex justify-center mb-5">
              <Image src="/logo.svg" alt="Zevform" width={32} height={32} />
            </div>
            <CardTitle className="text-[22px] font-semibold tracking-tight">Link expired</CardTitle>
            <CardDescription className="text-[13px] text-muted/70">
              This password reset link has expired or is invalid.
            </CardDescription>
          </CardHeader>
          <CardFooter className="flex flex-col gap-4 pb-6">
            <Button asChild className="w-full h-10 rounded-lg text-[13px]">
              <Link href="/forgot-password">Request a new link</Link>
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

  // Success state
  if (isSuccess) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-[#fafafa] dark:bg-background p-4">
        <Card className="w-full max-w-100 border-border/40 shadow-xs">
          <CardHeader className="space-y-1 text-center pb-4">
            <div className="flex justify-center mb-5">
              <div className="h-12 w-12 rounded-2xl bg-emerald-500 flex items-center justify-center">
                <IconCircleCheck className="h-6 w-6 text-white" />
              </div>
            </div>
            <CardTitle className="text-[22px] font-semibold tracking-tight">Password updated!</CardTitle>
            <CardDescription className="text-[13px] text-muted/70">
              Your password has been successfully reset.
            </CardDescription>
          </CardHeader>
          <CardContent className="text-center pb-6">
            <p className="text-[13px] text-muted/60">
              Redirecting you to the dashboard...
            </p>
          </CardContent>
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
          <CardTitle className="text-[22px] font-semibold tracking-tight">Reset your password</CardTitle>
          <CardDescription className="text-[13px] text-muted/70">
            Enter your new password below
          </CardDescription>
        </CardHeader>
        <form onSubmit={handleResetPassword}>
          <CardContent className="space-y-4 px-6">
            <div className="space-y-2">
              <Label htmlFor="password" className="text-[13px]">New password</Label>
              <Input
                id="password"
                type="password"
                placeholder="••••••••"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                required
                disabled={isLoading}
                minLength={6}
                className="h-10 rounded-lg text-[13px]"
              />
            </div>
            <div className="space-y-2">
              <Label htmlFor="confirmPassword" className="text-[13px]">Confirm new password</Label>
              <Input
                id="confirmPassword"
                type="password"
                placeholder="••••••••"
                value={confirmPassword}
                onChange={(e) => setConfirmPassword(e.target.value)}
                required
                disabled={isLoading}
                minLength={6}
                className="h-10 rounded-lg text-[13px]"
              />
            </div>
          </CardContent>
          <CardFooter className="flex flex-col gap-4 pb-6">
            <Button type="submit" className="w-full h-10 rounded-lg text-[13px]" disabled={isLoading}>
              {isLoading ? (
                <>
                  <IconLoader className="mr-2 h-4 w-4 animate-spin" />
                  Updating...
                </>
              ) : (
                'Reset password'
              )}
            </Button>
          </CardFooter>
        </form>
      </Card>
    </div>
  )
}
