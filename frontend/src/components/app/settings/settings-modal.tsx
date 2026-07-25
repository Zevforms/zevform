'use client'

import React, { useState, useRef } from 'react'
import { useRouter } from 'next/navigation'
import Image from 'next/image'
import { useWorkspace } from '@/store/workspace'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Switch } from '@/components/ui/switch'
import { IconSettingsGear1, IconCirclePerson, IconBell, IconCamera1, IconFolder1 } from '@central-icons-react/round-outlined-radius-3-stroke-1.5'
import { toast } from '@heroui/react'
import {
    Dialog,
    DialogContent,
    DialogHeader,
    DialogTitle,
} from '@/components/ui/dialog'
import {
    AlertDialog,
    AlertDialogAction,
    AlertDialogCancel,
    AlertDialogContent,
    AlertDialogDescription,
    AlertDialogFooter,
    AlertDialogHeader,
    AlertDialogTitle,
    AlertDialogTrigger,
} from '@/components/ui/alert-dialog'
import {
    Tabs,
    TabsContent,
    TabsList,
    TabsTrigger,
} from '@/components/ui/tabs'
import type { User } from '@/types/user'
import { apiFetch, clearTokens } from '@/lib/api'

interface SettingsModalProps {
    open: boolean
    onOpenChange: (open: boolean) => void
    user: User | null
    workspace: {
        id: string
        name: string
        slug: string
        icon?: string
    } | null
    defaultTab?: string
}

export function SettingsModal({ open, onOpenChange, user, workspace: initialWorkspace, defaultTab = 'workspace' }: SettingsModalProps) {
    const router = useRouter()
    const fileInputRef = useRef<HTMLInputElement>(null)
    const { triggerRefresh, updateWorkspace } = useWorkspace()
    
    // Workspace state
    const [workspace, setWorkspace] = useState(initialWorkspace)
    const [workspaceName, setWorkspaceName] = useState(initialWorkspace?.name || 'My Workspace')
    const [workspaceSlug, setWorkspaceSlug] = useState(initialWorkspace?.slug || '')
    const [workspaceIcon, setWorkspaceIcon] = useState(initialWorkspace?.icon || '')
    const [savingWorkspace, setSavingWorkspace] = useState(false)
    const [creatingWorkspace, setCreatingWorkspace] = useState(false)
    const [uploadingIcon, setUploadingIcon] = useState(false)
    const [hasInitialized, setHasInitialized] = useState(false)

    // Sync workspace state only when modal first opens
    React.useEffect(() => {
        if (open && !hasInitialized && initialWorkspace) {
            setWorkspace(initialWorkspace)
            setWorkspaceName(initialWorkspace.name || 'My Workspace')
            setWorkspaceSlug(initialWorkspace.slug || '')
            setWorkspaceIcon(initialWorkspace.icon || '')
            setHasInitialized(true)
        }
        if (!open) {
            setHasInitialized(false)
        }
    }, [open, initialWorkspace, hasInitialized])
    
    // Profile state
    const [fullName, setFullName] = useState(user?.user_metadata?.full_name || '')
    const [newEmail, setNewEmail] = useState('')
    const [savingProfile, setSavingProfile] = useState(false)
    const [updatingEmail, setUpdatingEmail] = useState(false)
    
    // Password state
    const [newPassword, setNewPassword] = useState('')
    const [updatingPassword, setUpdatingPassword] = useState(false)
    
    // Notification state
    const [emailNotifications, setEmailNotifications] = useState(true)
    const [weeklyDigest, setWeeklyDigest] = useState(false)
    const [newResponseNotif, setNewResponseNotif] = useState(true)
    const [formPublishedNotif, setFormPublishedNotif] = useState(true)
    const [savingNotifications, setSavingNotifications] = useState(false)
    const [notificationsLoaded, setNotificationsLoaded] = useState(false)
    
    // Delete state
    const [deleting, setDeleting] = useState(false)
    const [deletingAccount, setDeletingAccount] = useState(false)
    


    const handleIconUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
        const file = e.target.files?.[0]
        if (!file) return

        // Validate file type
        if (!file.type.startsWith('image/')) {
            toast.danger('Please upload an image file')
            return
        }

        // Validate file size (max 10MB)
        if (file.size > 10 * 1024 * 1024) {
            toast.danger('Image must be less than 10MB')
            return
        }

        setUploadingIcon(true)
        try {
            const formData = new FormData()
            formData.append('file', file)
            formData.append('category', 'workspace-icons')

            const response = await apiFetch('/api/upload', {
                method: 'POST',
                body: formData,
            })

            if (!response.ok) {
                toast.danger('Failed to upload image')
                return
            }

            const data = await response.json()
            setWorkspaceIcon(data.url)
            // Auto-save icon to backend
            if (workspace) {
                await apiFetch(`/api/workspaces/${workspace.id}`, {
                    method: 'PATCH',
                    headers: { 'Content-Type': 'application/json' },
                    body: JSON.stringify({ icon: data.url }),
                })
                updateWorkspace({
                    id: workspace.id,
                    name: workspaceName,
                    slug: workspaceSlug,
                    icon: data.url,
                    role: 'owner',
                    isOwner: true,
                })
                triggerRefresh()
            }
            toast.success('Icon uploaded!')
        } catch {
            toast.danger('Failed to upload image')
        } finally {
            setUploadingIcon(false)
        }
    }

    const handleCreateWorkspace = async () => {
        setCreatingWorkspace(true)
        try {
            const response = await apiFetch('/api/workspaces', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ 
                    name: workspaceName || 'My Workspace',
                    slug: workspaceSlug || user?.id?.slice(0, 8) || 'workspace',
                    icon: workspaceIcon
                }),
            })
            
            if (response.ok) {
                const data = await response.json()
                setWorkspace(data.workspace)
                toast.success('Workspace created!')
                router.refresh()
            } else {
                const data = await response.json()
                toast.danger(data.error || 'Failed to create workspace')
            }
        } catch {
            toast.danger('Failed to create workspace')
        } finally {
            setCreatingWorkspace(false)
        }
    }

    const handleSaveWorkspace = async () => {
        // If no workspace or workspace ID equals user ID (default/fake workspace), create new one
        if (!workspace || workspace.id === user?.id) {
            await handleCreateWorkspace()
            return
        }
        
        setSavingWorkspace(true)
        try {
            const response = await apiFetch(`/api/workspaces/${workspace.id}`, {
                method: 'PATCH',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ name: workspaceName, slug: workspaceSlug, icon: workspaceIcon }),
            })
            
            if (response.ok) {
                const data = await response.json()
                // Update the workspace in the store
                if (data.workspace) {
                    updateWorkspace({
                        id: data.workspace.id,
                        name: data.workspace.name,
                        slug: data.workspace.slug,
                        icon: data.workspace.icon,
                        role: 'owner',
                        isOwner: true,
                    })
                }
                triggerRefresh()
                toast.success('Workspace settings saved')
                router.refresh()
            } else {
                const data = await response.json()
                toast.danger(data.error || 'Failed to save workspace settings')
            }
        } catch {
            toast.danger('Failed to save workspace settings')
        } finally {
            setSavingWorkspace(false)
        }
    }

    const handleUpdateProfile = async () => {
        setSavingProfile(true)
        try {
            const response = await apiFetch('/api/account/profile', {
                method: 'PATCH',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ full_name: fullName }),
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
            setSavingProfile(false)
        }
    }

    const handleUpdateEmail = async () => {
        if (!newEmail || newEmail === user?.email) {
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
                router.refresh()
            }
        } catch {
            toast.danger('Failed to update email')
        } finally {
            setUpdatingEmail(false)
        }
    }

    const handleChangePassword = async () => {
        if (!newPassword) {
            toast.danger('Please enter a new password')
            return
        }
        
        if (newPassword.length < 6) {
            toast.danger('Password must be at least 6 characters')
            return
        }
        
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
            }
        } catch {
            toast.danger('Failed to change password')
        } finally {
            setUpdatingPassword(false)
        }
    }

    // Load notification preferences
    const loadNotificationPreferences = async () => {
        if (notificationsLoaded) return
        try {
            const response = await apiFetch('/api/notifications/preferences')
            if (response.ok) {
                const data = await response.json()
                const prefs = data.preferences
                setEmailNotifications(prefs.email_notifications ?? true)
                setWeeklyDigest(prefs.weekly_digest ?? false)
                setNewResponseNotif(prefs.new_response ?? true)
                setFormPublishedNotif(prefs.form_published ?? true)
                setNotificationsLoaded(true)
            }
        } catch (error) {
            console.error('Failed to load notification preferences:', error)
        }
    }

    // Save notification preferences
    const saveNotificationPreferences = async (updates: Record<string, boolean>) => {
        setSavingNotifications(true)
        try {
            const response = await apiFetch('/api/notifications/preferences', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({
                    email_notifications: updates.email_notifications ?? emailNotifications,
                    weekly_digest: updates.weekly_digest ?? weeklyDigest,
                    new_response: updates.new_response ?? newResponseNotif,
                    form_published: updates.form_published ?? formPublishedNotif,
                }),
            })
            
            if (response.ok) {
                toast.success('Notification preferences saved')
            } else {
                toast.danger('Failed to save preferences')
            }
        } catch {
            toast.danger('Failed to save preferences')
        } finally {
            setSavingNotifications(false)
        }
    }

    const handleNotificationChange = (key: string, value: boolean) => {
        switch (key) {
            case 'email_notifications':
                setEmailNotifications(value)
                break
            case 'weekly_digest':
                setWeeklyDigest(value)
                break
            case 'new_response':
                setNewResponseNotif(value)
                break
            case 'form_published':
                setFormPublishedNotif(value)
                break
        }
        saveNotificationPreferences({ [key]: value })
    }

    const handleDeleteWorkspace = async () => {
        if (!workspace) return
        
        setDeleting(true)
        try {
            const response = await apiFetch(`/api/workspaces/${workspace.id}`, {
                method: 'DELETE',
            })
            
            if (response.ok) {
                toast.success('Workspace deleted')
                onOpenChange(false)
                router.push('/home')
                router.refresh()
            } else {
                const data = await response.json()
                toast.danger(data.error || 'Failed to delete workspace')
            }
        } catch {
            toast.danger('Failed to delete workspace')
        } finally {
            setDeleting(false)
        }
    }

    const handleDeleteAccount = async () => {
        setDeletingAccount(true)
        try {
            const response = await apiFetch('/api/account', {
                method: 'DELETE',
            })
            
            if (response.ok) {
                toast.success('Account deleted')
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

    return (
        <Dialog open={open} onOpenChange={onOpenChange}>
            <DialogContent className="max-w-135 h-150 overflow-hidden p-0 flex flex-col">
                <DialogHeader className="px-6 pt-5 pb-4 shrink-0">
                    <DialogTitle className="text-[17px] font-semibold">Settings</DialogTitle>
                </DialogHeader>
                
                <Tabs defaultValue={defaultTab} key={defaultTab} className="flex-1 flex flex-col min-h-0">
                    <div className="px-6 border-b shrink-0">
                        <TabsList className="h-10 bg-transparent p-0 w-max justify-start gap-6">
                            <TabsTrigger 
                                value="workspace" 
                                className="h-10 px-0 pb-3 pt-2 rounded-none border-0 border-b-2 border-b-transparent data-[state=active]:border-b-primary data-[state=active]:bg-transparent data-[state=active]:shadow-none dark:data-[state=active]:bg-transparent dark:data-[state=active]:border-0 dark:data-[state=active]:border-b-2 dark:data-[state=active]:border-b-primary text-[13px] focus:outline-none focus-visible:outline-none focus-visible:ring-0 focus-visible:border-0 focus-visible:border-b-2"
                            >
                                <IconSettingsGear1 className="w-4 h-4 mr-1.5" />
                                Workspace
                            </TabsTrigger>
                            <TabsTrigger 
                                value="profile" 
                                className="h-10 px-0 pb-3 pt-2 rounded-none border-0 border-b-2 border-b-transparent data-[state=active]:border-b-primary data-[state=active]:bg-transparent data-[state=active]:shadow-none dark:data-[state=active]:bg-transparent dark:data-[state=active]:border-0 dark:data-[state=active]:border-b-2 dark:data-[state=active]:border-b-primary text-[13px] focus:outline-none focus-visible:outline-none focus-visible:ring-0 focus-visible:border-0 focus-visible:border-b-2"
                            >
                                <IconCirclePerson className="w-4 h-4 mr-1.5" />
                                Profile
                            </TabsTrigger>
                            <TabsTrigger 
                                value="notifications" 
                                className="h-10 px-0 pb-3 pt-2 rounded-none border-0 border-b-2 border-b-transparent data-[state=active]:border-b-primary data-[state=active]:bg-transparent data-[state=active]:shadow-none dark:data-[state=active]:bg-transparent dark:data-[state=active]:border-0 dark:data-[state=active]:border-b-2 dark:data-[state=active]:border-b-primary text-[13px] focus:outline-none focus-visible:outline-none focus-visible:ring-0 focus-visible:border-0 focus-visible:border-b-2"
                            >
                                <IconBell className="w-4 h-4 mr-1.5" />
                                Notifications
                            </TabsTrigger>
                        </TabsList>
                    </div>
                    
                    <div className="flex-1 overflow-y-auto px-6 py-4">
                        {/* Workspace Tab */}
                        <TabsContent value="workspace" className="mt-0 space-y-4">
                            <div className="space-y-1.5">
                                <Label className="text-[12px]">Workspace icon</Label>
                                <div className="flex items-center gap-3">
                                    <div 
                                        onClick={() => fileInputRef.current?.click()}
                                        className="relative w-14 h-14 rounded-lg bg-default flex items-center justify-center text-2xl cursor-pointer hover:bg-default/80 transition-colors group overflow-hidden"
                                    >
                                        {workspaceIcon?.startsWith('http') ? (
                                            <Image src={workspaceIcon} alt="Workspace icon" fill className="object-cover" sizes="56px" />
                                        ) : (
                                            <IconFolder1 className="w-6 h-6 text-muted" />
                                        )}
                                        <div className="absolute inset-0 bg-black/50 opacity-0 group-hover:opacity-100 transition-opacity flex items-center justify-center">
                                            <IconCamera1 className="w-5 h-5 text-white" />
                                        </div>
                                    </div>
                                    <div className="flex flex-col gap-1">
                                        <Button 
                                            variant="outline" 
                                            size="sm" 
                                            className="h-7 text-[11px]"
                                            onClick={() => fileInputRef.current?.click()}
                                            disabled={uploadingIcon}
                                        >
                                            {uploadingIcon ? 'Uploading...' : 'Upload image'}
                                        </Button>
                                        <p className="text-[10px] text-muted">PNG, JPG up to 10MB</p>
                                    </div>
                                    <input
                                        ref={fileInputRef}
                                        type="file"
                                        accept="image/*"
                                        onChange={handleIconUpload}
                                        className="hidden"
                                    />
                                </div>
                            </div>
                            <div className="space-y-1.5">
                                <Label htmlFor="workspace-name" className="text-[12px]">Workspace name</Label>
                                <Input 
                                    id="workspace-name" 
                                    value={workspaceName}
                                    onChange={(e) => setWorkspaceName(e.target.value)}
                                    className="h-9 text-[13px]" 
                                />
                            </div>
                            <Button 
                                size="sm" 
                                className="h-8 text-[12px]"
                                onClick={handleSaveWorkspace}
                                disabled={savingWorkspace || creatingWorkspace}
                            >
                                {creatingWorkspace ? 'Creating...' : savingWorkspace ? 'Saving...' : workspace ? 'Save changes' : 'Create Workspace'}
                            </Button>
                            
                            {workspace && (
                                <div className="border-t pt-4 mt-4">
                                    <div className="flex items-center justify-between p-4 border border-danger/30 rounded-lg">
                                        <div>
                                            <p className="font-medium text-[13px] text-danger">Delete workspace</p>
                                            <p className="text-[12px] text-muted/70">
                                                Permanently delete this workspace and all its data
                                            </p>
                                        </div>
                                        <AlertDialog>
                                            <AlertDialogTrigger asChild>
                                                <Button 
                                                    variant="outline" 
                                                    size="sm" 
                                                    className="h-8 text-[12px] text-danger border-danger/50 hover:bg-danger hover:text-danger-foreground"
                                                >
                                                    Delete
                                                </Button>
                                            </AlertDialogTrigger>
                                            <AlertDialogContent>
                                                <AlertDialogHeader>
                                                    <AlertDialogTitle>Are you absolutely sure?</AlertDialogTitle>
                                                    <AlertDialogDescription>
                                                        This action cannot be undone. This will permanently delete your
                                                        workspace and remove all associated forms and responses.
                                                    </AlertDialogDescription>
                                                </AlertDialogHeader>
                                                <AlertDialogFooter>
                                                    <AlertDialogCancel>Cancel</AlertDialogCancel>
                                                    <AlertDialogAction
                                                        onClick={handleDeleteWorkspace}
                                                        disabled={deleting}
                                                        className="bg-danger text-danger-foreground hover:bg-danger/90"
                                                    >
                                                        {deleting ? 'Deleting...' : 'Delete workspace'}
                                                    </AlertDialogAction>
                                                </AlertDialogFooter>
                                            </AlertDialogContent>
                                        </AlertDialog>
                                    </div>
                                </div>
                            )}
                        </TabsContent>

                        {/* Profile Tab */}
                        <TabsContent value="profile" className="mt-0 space-y-4">
                            <div className="grid grid-cols-2 gap-4">
                                <div className="space-y-1.5">
                                    <Label htmlFor="name" className="text-[12px]">Full name</Label>
                                    <Input
                                        id="name"
                                        value={fullName}
                                        onChange={(e) => setFullName(e.target.value)}
                                        placeholder="Enter your name"
                                        className="h-9 text-[13px]"
                                    />
                                </div>
                                <div className="space-y-1.5">
                                    <Label htmlFor="current-email" className="text-[12px]">Current email</Label>
                                    <Input id="current-email" value={user?.email || ''} disabled className="h-9 text-[13px] bg-default/50" />
                                </div>
                            </div>
                            <Button 
                                size="sm" 
                                className="h-8 text-[12px]"
                                onClick={handleUpdateProfile}
                                disabled={savingProfile}
                            >
                                {savingProfile ? 'Updating...' : 'Update profile'}
                            </Button>
                            
                            <div className="border-t pt-4 mt-4">
                                <h3 className="font-medium text-[13px] mb-3">Update Credentials</h3>
                                <div className="grid grid-cols-2 gap-4">
                                    <div className="space-y-2">
                                        <div className="space-y-1.5">
                                            <Label htmlFor="new-email" className="text-[12px]">New email address</Label>
                                            <Input
                                                id="new-email"
                                                type="email"
                                                value={newEmail}
                                                onChange={(e) => setNewEmail(e.target.value)}
                                                placeholder="Enter new email"
                                                className="h-9 text-[13px]"
                                            />
                                        </div>
                                        <Button 
                                            size="sm" 
                                            className="h-8 text-[12px]"
                                            onClick={handleUpdateEmail}
                                            disabled={updatingEmail || !newEmail}
                                        >
                                            {updatingEmail ? 'Sending...' : 'Update email'}
                                        </Button>
                                    </div>
                                    <div className="space-y-2">
                                        <div className="space-y-1.5">
                                            <Label htmlFor="new-password" className="text-[12px]">New password</Label>
                                            <Input
                                                id="new-password"
                                                type="password"
                                                value={newPassword}
                                                onChange={(e) => setNewPassword(e.target.value)}
                                                placeholder="Enter new password"
                                                className="h-9 text-[13px]"
                                            />
                                        </div>
                                        <Button 
                                            size="sm" 
                                            className="h-8 text-[12px]"
                                            onClick={handleChangePassword}
                                            disabled={updatingPassword || !newPassword}
                                        >
                                            {updatingPassword ? 'Updating...' : 'Change password'}
                                        </Button>
                                    </div>
                                </div>
                            </div>
                            
                            <div className="border-t pt-4 mt-4">
                                <div className="flex items-center justify-between p-4 border border-danger/30 rounded-lg">
                                    <div>
                                        <p className="font-medium text-[13px] text-danger">Delete account</p>
                                        <p className="text-[12px] text-muted/70">
                                            Permanently delete your account and all associated data
                                        </p>
                                    </div>
                                    <AlertDialog>
                                        <AlertDialogTrigger asChild>
                                            <Button 
                                                variant="outline" 
                                                size="sm" 
                                                className="h-8 text-[12px] text-danger border-danger/50 hover:bg-danger hover:text-danger-foreground"
                                            >
                                                Delete
                                            </Button>
                                        </AlertDialogTrigger>
                                        <AlertDialogContent>
                                            <AlertDialogHeader>
                                                <AlertDialogTitle>Delete your account?</AlertDialogTitle>
                                                <AlertDialogDescription>
                                                    This action cannot be undone. This will permanently delete your
                                                    account, all workspaces you own, and all associated forms and responses.
                                                </AlertDialogDescription>
                                            </AlertDialogHeader>
                                            <AlertDialogFooter>
                                                <AlertDialogCancel>Cancel</AlertDialogCancel>
                                                <AlertDialogAction
                                                    onClick={handleDeleteAccount}
                                                    disabled={deletingAccount}
                                                    className="bg-danger text-danger-foreground hover:bg-danger/90"
                                                >
                                                    {deletingAccount ? 'Deleting...' : 'Delete account'}
                                                </AlertDialogAction>
                                            </AlertDialogFooter>
                                        </AlertDialogContent>
                                    </AlertDialog>
                                </div>
                            </div>
                        </TabsContent>

                        {/* Notifications Tab */}
                        <TabsContent value="notifications" className="mt-0 space-y-4" onFocus={loadNotificationPreferences}>
                            <div>
                                <h3 className="font-medium text-[13px] mb-1">Email Notifications</h3>
                                <p className="text-[11px] text-muted/70 mb-4">
                                    Choose which emails you&apos;d like to receive.
                                </p>
                            </div>
                            
                            <div className="flex items-center justify-between py-2">
                                <div>
                                    <p className="font-medium text-[13px]">All email notifications</p>
                                    <p className="text-[12px] text-muted/70">
                                        Master toggle for all email notifications
                                    </p>
                                </div>
                                <Switch 
                                    checked={emailNotifications} 
                                    onCheckedChange={(value) => handleNotificationChange('email_notifications', value)}
                                    disabled={savingNotifications}
                                />
                            </div>
                            
                            <div className="border-t border-border/50 pt-4 space-y-4">
                                <div className="flex items-center justify-between">
                                    <div>
                                        <p className="font-medium text-[13px]">New response alerts</p>
                                        <p className="text-[12px] text-muted/70">
                                            Get notified when someone submits a response
                                        </p>
                                    </div>
                                    <Switch 
                                        checked={newResponseNotif} 
                                        onCheckedChange={(value) => handleNotificationChange('new_response', value)}
                                        disabled={savingNotifications || !emailNotifications}
                                    />
                                </div>
                                
                                <div className="flex items-center justify-between">
                                    <div>
                                        <p className="font-medium text-[13px]">Form published</p>
                                        <p className="text-[12px] text-muted/70">
                                            Confirmation when your form goes live
                                        </p>
                                    </div>
                                    <Switch 
                                        checked={formPublishedNotif} 
                                        onCheckedChange={(value) => handleNotificationChange('form_published', value)}
                                        disabled={savingNotifications || !emailNotifications}
                                    />
                                </div>
                                
                                <div className="flex items-center justify-between">
                                    <div>
                                        <p className="font-medium text-[13px]">Weekly digest</p>
                                        <p className="text-[12px] text-muted/70">
                                            Receive a weekly summary of your forms
                                        </p>
                                    </div>
                                    <Switch 
                                        checked={weeklyDigest}
                                        onCheckedChange={(value) => handleNotificationChange('weekly_digest', value)}
                                        disabled={savingNotifications || !emailNotifications}
                                    />
                                </div>
                            </div>
                            
                            {savingNotifications && (
                                <p className="text-[11px] text-muted">Saving...</p>
                            )}
                        </TabsContent>
                    </div>
                </Tabs>
            </DialogContent>
        </Dialog>
    )
}
