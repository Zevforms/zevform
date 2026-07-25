'use client'

import { useRef, useState } from 'react'
import { useRouter } from 'next/navigation'
import { uploads, apiFetch, clearTokens } from '@/lib/api'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog'
import { toast } from '@heroui/react'
import { IconPencil } from '@central-icons-react/round-outlined-radius-3-stroke-1.5'
import type { User } from '@/types/user'

interface ProfileSettingsProps {
  user: User
}

export function ProfileSettings({ user }: ProfileSettingsProps) {
  const router = useRouter()
  const fileInputRef = useRef<HTMLInputElement>(null)

  const [fullName, setFullName] = useState(user.user_metadata?.full_name || user.full_name || '')
  const [avatarUrl, setAvatarUrl] = useState<string>(user.user_metadata?.avatar_url || user.avatar_url || '')
  const [saving, setSaving] = useState(false)
  const [uploading, setUploading] = useState(false)

  // Email
  const [editingEmail, setEditingEmail] = useState(false)
  const [newEmail, setNewEmail] = useState('')
  const [updatingEmail, setUpdatingEmail] = useState(false)

  // Password
  const [editingPassword, setEditingPassword] = useState(false)
  const [newPassword, setNewPassword] = useState('')
  const [confirmPassword, setConfirmPassword] = useState('')
  const [updatingPassword, setUpdatingPassword] = useState(false)

  // Delete
  const [deletingAccount, setDeletingAccount] = useState(false)
  const [deleteAccountOpen, setDeleteAccountOpen] = useState(false)

  const handleSave = async () => {
    setSaving(true)
    try {
      const response = await apiFetch('/api/account/profile', {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ full_name: fullName, avatar_url: avatarUrl }),
      })
      if (!response.ok) {
        const data = await response.json()
        toast.danger(data.error || 'Failed to update profile')
      } else {
        toast.success('Profile updated')
        router.refresh()
      }
    } catch {
      toast.danger('Failed to update profile')
    } finally {
      setSaving(false)
    }
  }

  const handleAvatarUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0]
    if (!file) return

    if (file.size > 10 * 1024 * 1024) {
      toast.danger('File too large. Max 10MB.')
      return
    }

    setUploading(true)
    try {
      const data = await uploads.upload(file, 'avatars', '')
      setAvatarUrl(data.url)
      // Persist avatar to profile
      await apiFetch('/api/account/profile', {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ avatar_url: data.url }),
      })
      toast.success('Avatar updated')
      router.refresh()
    } catch {
      toast.danger('Failed to upload avatar')
    } finally {
      setUploading(false)
      if (fileInputRef.current) fileInputRef.current.value = ''
    }
  }

  const handleUpdateEmail = async () => {
    if (!newEmail || newEmail === user.email) {
      toast.danger('Please enter a new email address')
      return
    }
    setUpdatingEmail(true)
    try {
      const response = await apiFetch('/api/account/profile', {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email: newEmail }),
      })
      if (!response.ok) {
        const data = await response.json()
        toast.danger(data.error || 'Failed to update email')
      } else {
        toast.success('Email updated successfully')
        setNewEmail('')
        setEditingEmail(false)
        router.refresh()
      }
    } catch {
      toast.danger('Failed to update email')
    } finally {
      setUpdatingEmail(false)
    }
  }

  const handleChangePassword = async () => {
    if (!newPassword) { toast.danger('Please enter a new password'); return }
    if (newPassword.length < 6) { toast.danger('Password must be at least 6 characters'); return }
    if (newPassword !== confirmPassword) { toast.danger('Passwords do not match'); return }

    setUpdatingPassword(true)
    try {
      const response = await apiFetch('/api/account/password', {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ new_password: newPassword }),
      })
      if (!response.ok) {
        const data = await response.json()
        toast.danger(data.error || 'Failed to change password')
      } else {
        toast.success('Password updated successfully')
        setNewPassword('')
        setConfirmPassword('')
        setEditingPassword(false)
      }
    } catch {
      toast.danger('Failed to change password')
    } finally {
      setUpdatingPassword(false)
    }
  }

  const handleDeleteAccount = async () => {
    setDeletingAccount(true)
    try {
      const response = await apiFetch('/api/account', { method: 'DELETE' })
      if (response.ok) {
        toast.success('Account deleted')
        setDeleteAccountOpen(false)
        clearTokens()
        router.push('/')
      } else {
        const data = await response.json()
        toast.danger(data.error || 'Failed to delete account')
      }
    } catch {
      toast.danger('Failed to delete account')
    } finally {
      setDeletingAccount(false)
    }
  }

  const initials = (fullName || user.email || '?')
    .split(' ')
    .map((w: string) => w[0])
    .join('')
    .slice(0, 2)
    .toUpperCase()

  return (
    <div className="px-6 pb-16 max-w-175 mx-auto">
      <h1 className="text-2xl font-semibold tracking-tight">Profile</h1>

      {/* Profile info card */}
      <div className="mt-8 rounded-2xl border border-border/60 bg-white dark:bg-default/30 divide-y divide-border/50">
        {/* Profile picture */}
        <div className="flex items-center justify-between px-5 py-4">
          <span className="text-[13px] font-medium">Profile picture</span>
          <button
            type="button"
            onClick={() => fileInputRef.current?.click()}
            className="group relative size-9 rounded-full overflow-hidden bg-default border border-border/50 flex items-center justify-center text-[11px] font-medium text-muted hover:opacity-80 transition-opacity shrink-0"
            disabled={uploading}
          >
            {avatarUrl ? (
              <img src={avatarUrl} alt="Avatar" className="size-full object-cover" />
            ) : (
              initials
            )}
            <div className="absolute inset-0 flex items-center justify-center bg-black/40 opacity-0 group-hover:opacity-100 transition-opacity">
              <IconPencil className="size-3.5 text-white" />
            </div>
          </button>
          <input
            ref={fileInputRef}
            type="file"
            accept="image/jpeg,image/png,image/gif,image/webp,image/svg+xml"
            className="hidden"
            onChange={handleAvatarUpload}
          />
        </div>

        {/* Email */}
        <div className="flex items-center justify-between px-5 py-4">
          <span className="text-[13px] font-medium">Email</span>
          <div className="flex items-center gap-2">
            <span className="text-[13px] text-muted">{user.email}</span>
            <button
              onClick={() => setEditingEmail(!editingEmail)}
              className="text-muted/60 hover:text-foreground transition-colors"
            >
              <IconPencil size={14} />
            </button>
          </div>
        </div>

        {/* Email edit row */}
        {editingEmail && (
          <div className="flex items-center justify-between px-5 py-4">
            <span className="text-[13px] text-muted">New email</span>
            <div className="flex items-center gap-2">
              <Input
                type="email"
                value={newEmail}
                onChange={(e) => setNewEmail(e.target.value)}
                placeholder="Enter new email"
                className="h-8 w-52 text-[13px] border-border/50"
              />
              <Button size="sm" className="h-8 text-[12px]" onClick={handleUpdateEmail} disabled={updatingEmail || !newEmail}>
                {updatingEmail ? 'Sending...' : 'Save'}
              </Button>
            </div>
          </div>
        )}

        {/* Full name */}
        <div className="flex items-center justify-between px-5 py-4">
          <span className="text-[13px] font-medium">Full name</span>
          <Input
            value={fullName}
            onChange={(e) => setFullName(e.target.value)}
            onBlur={handleSave}
            placeholder="Enter your name"
            className="h-8 w-44 text-[13px] text-right border-border/50"
          />
        </div>

        {/* Password */}
        <div className="flex items-center justify-between px-5 py-4">
          <span className="text-[13px] font-medium">Password</span>
          <button
            onClick={() => setEditingPassword(!editingPassword)}
            className="text-[13px] text-muted hover:text-foreground transition-colors"
          >
            Change password
          </button>
        </div>

        {/* Password edit rows */}
        {editingPassword && (
          <>
            <div className="flex items-center justify-between px-5 py-4">
              <span className="text-[13px] text-muted">New password</span>
              <Input
                type="password"
                value={newPassword}
                onChange={(e) => setNewPassword(e.target.value)}
                placeholder="New password"
                className="h-8 w-44 text-[13px] border-border/50"
              />
            </div>
            <div className="flex items-center justify-between px-5 py-4">
              <span className="text-[13px] text-muted">Confirm password</span>
              <div className="flex items-center gap-2">
                <Input
                  type="password"
                  value={confirmPassword}
                  onChange={(e) => setConfirmPassword(e.target.value)}
                  placeholder="Confirm"
                  className="h-8 w-36 text-[13px] border-border/50"
                />
                <Button size="sm" className="h-8 text-[12px]" onClick={handleChangePassword} disabled={updatingPassword || !newPassword || !confirmPassword}>
                  {updatingPassword ? 'Saving...' : 'Save'}
                </Button>
              </div>
            </div>
          </>
        )}
      </div>

      {/* Danger zone */}
      <h2 className="text-sm font-semibold mt-10 mb-3">Danger zone</h2>
      <div className="rounded-lg border border-border/60 bg-white dark:bg-default/30">
        <div className="flex items-center justify-between px-5 py-4">
          <span className="text-[13px] font-medium">Delete your account</span>
          <button
            onClick={() => setDeleteAccountOpen(true)}
            className="text-[13px] text-danger hover:text-danger/80 font-medium transition-colors"
          >
            Delete account
          </button>
        </div>
      </div>

      {/* Delete account modal */}
      <Dialog open={deleteAccountOpen} onOpenChange={setDeleteAccountOpen}>
        <DialogContent className="sm:max-w-md p-5">
          <DialogHeader>
            <DialogTitle>Delete your account?</DialogTitle>
            <DialogDescription className="pt-1">
              This action cannot be undone. This will permanently delete your account, all workspaces you own, and all associated forms and responses.
            </DialogDescription>
          </DialogHeader>
          <DialogFooter className="pt-2">
            <Button variant="outline" size="sm" onClick={() => setDeleteAccountOpen(false)}>
              Cancel
            </Button>
            <Button
              variant="destructive"
              size="sm"
              disabled={deletingAccount}
              onClick={handleDeleteAccount}
            >
              {deletingAccount ? 'Deleting...' : 'Delete account'}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  )
}
