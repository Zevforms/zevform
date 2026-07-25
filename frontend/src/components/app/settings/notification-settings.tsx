'use client'

import { useState } from 'react'
import { Switch } from '@/components/ui/switch'

export function NotificationSettings() {
  const [emailNotifications, setEmailNotifications] = useState(true)
  const [weeklyDigest, setWeeklyDigest] = useState(false)

  return (
    <div className="px-6 pb-16 max-w-175 mx-auto">
      <h1 className="text-2xl font-semibold tracking-tight">Notifications</h1>

      {/* Form notifications */}
      <h2 className="text-sm font-semibold mt-8 mb-1">Form notifications</h2>
      <p className="text-[12px] text-muted/70 mb-3">Choose how to be notified for form activity</p>

      <div className="rounded-2xl border border-border/60 bg-white dark:bg-default/30 divide-y divide-border/50">
        <div className="flex items-center justify-between px-5 py-4">
          <div>
            <p className="text-[13px] font-medium">Email notifications</p>
            <p className="text-[11px] text-muted/60 mt-0.5">Receive email when you get new responses</p>
          </div>
          <Switch checked={emailNotifications} onCheckedChange={setEmailNotifications} />
        </div>
        <div className="flex items-center justify-between px-5 py-4">
          <div>
            <p className="text-[13px] font-medium">Weekly digest</p>
            <p className="text-[11px] text-muted/60 mt-0.5">Receive a weekly summary of your forms</p>
          </div>
          <Switch checked={weeklyDigest} onCheckedChange={setWeeklyDigest} />
        </div>
      </div>
    </div>
  )
}
