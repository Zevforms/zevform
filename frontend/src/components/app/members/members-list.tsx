'use client'

import { useEffect, useState } from 'react'
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog'
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu'
import { IconDotGrid1x3Vertical, IconClock, IconEmail1, IconCircleX, IconLoader, IconUserRemove, IconShieldCheck, IconUser, IconPeople } from '@central-icons-react/round-outlined-radius-3-stroke-1.5'
import { InviteMemberButton } from '@/components/app/members/invite-member-button'
import { useWorkspace } from '@/store/workspace'
import { formatDistanceToNow } from 'date-fns'
import { toast } from '@heroui/react'
import { apiFetch } from '@/lib/api'

interface WorkspaceMember {
  id: string
  email: string
  name: string | null
  avatar: string | null
  role: string
  joinedAt: string
}

interface TeamInvitation {
  id: string
  email: string
  role: string
  created_at: string
  expires_at: string
}

interface MembersData {
  members: WorkspaceMember[]
  invitations: TeamInvitation[]
  currentUser: {
    id: string
    email: string
    name: string
    avatar?: string
  }
}

export function MembersList() {
  const { activeWorkspace, isLoading: workspaceLoading } = useWorkspace()
  const [data, setData] = useState<MembersData | null>(null)
  const [isLoading, setIsLoading] = useState(true)
  const [removingMember, setRemovingMember] = useState<string | null>(null)
  const [updatingRole, setUpdatingRole] = useState<string | null>(null)
  const [memberToRemove, setMemberToRemove] = useState<WorkspaceMember | null>(null)
  const [cancellingInvite, setCancellingInvite] = useState<string | null>(null)

  const fetchMembers = async () => {
    if (!activeWorkspace) {
      setIsLoading(false)
      return
    }

    setIsLoading(true)
    try {
      const response = await apiFetch(`/api/workspaces/${activeWorkspace.id}/members`)
      if (response.ok) {
        const result = await response.json()
        setData(result)
      }
    } catch (error) {
      console.error('Failed to fetch members:', error)
    } finally {
      setIsLoading(false)
    }
  }

  useEffect(() => {
    if (!workspaceLoading) {
      fetchMembers()
    }
  }, [activeWorkspace, workspaceLoading])

  const handleRemoveMember = async () => {
    if (!activeWorkspace || !memberToRemove) return

    setRemovingMember(memberToRemove.id)
    try {
      const response = await apiFetch(`/api/workspaces/${activeWorkspace.id}/members/${memberToRemove.id}`, {
        method: 'DELETE',
      })

      if (response.ok) {
        toast.success('Member removed from workspace')
        fetchMembers()
      } else {
        const error = await response.json()
        toast.danger(error.error || 'Failed to remove member')
      }
    } catch {
      toast.danger('Something went wrong')
    } finally {
      setRemovingMember(null)
      setMemberToRemove(null)
    }
  }

  const handleUpdateRole = async (memberId: string, newRole: 'admin' | 'member') => {
    if (!activeWorkspace) return

    setUpdatingRole(memberId)
    try {
      const response = await apiFetch(`/api/workspaces/${activeWorkspace.id}/members/${memberId}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ role: newRole }),
      })

      if (response.ok) {
        toast.success(`Role updated to ${newRole}`)
        fetchMembers()
      } else {
        const error = await response.json()
        toast.danger(error.error || 'Failed to update role')
      }
    } catch {
      toast.danger('Something went wrong')
    } finally {
      setUpdatingRole(null)
    }
  }

  const handleCancelInvitation = async (invitationId: string) => {
    if (!activeWorkspace) return

    setCancellingInvite(invitationId)
    try {
      const response = await apiFetch(`/api/workspaces/${activeWorkspace.id}/invitations/${invitationId}`, {
        method: 'DELETE',
      })

      if (response.ok) {
        toast.success('Invitation cancelled')
        fetchMembers()
      } else {
        toast.danger('Failed to cancel invitation')
      }
    } catch {
      toast.danger('Something went wrong')
    } finally {
      setCancellingInvite(null)
    }
  }

  const getInitials = (name: string) => {
    const parts = name.trim().split(/\s+/)
    if (parts.length >= 2) {
      return (parts[0][0] + parts[1][0]).toUpperCase()
    }
    return name.slice(0, 2).toUpperCase()
  }

  const getRoleBadgeClass = (role: string) => {
    switch (role.toLowerCase()) {
      case 'owner':
        return 'bg-yellow-50 text-yellow-700 dark:bg-yellow-950 dark:text-yellow-400'
      case 'admin':
        return 'bg-accent-soft text-accent-soft-foreground'
      default:
        return 'bg-default text-muted'
    }
  }

  if (isLoading || workspaceLoading) {
    return (
      <div className="flex items-center justify-center min-h-100">
        <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-accent"></div>
      </div>
    )
  }

  if (!activeWorkspace) {
    return (
      <div className="text-center py-12 text-muted">
        Please select a workspace
      </div>
    )
  }

  const members = data?.members || []
  const invitations = data?.invitations || []
  const currentUser = data?.currentUser

  return (
    <div className="space-y-8">
      {/* Header */}
      <div className="flex items-start justify-between">
        <div>
          <h1 className="text-[17px] font-semibold tracking-tight">Members</h1>
          <p className="text-[13px] text-muted/80 mt-0.5">
            Manage who has access to Zevform
          </p>
        </div>
        <InviteMemberButton onSuccess={fetchMembers} />
      </div>

      {/* Pending Invitations */}
      {invitations.length > 0 && (
        <div>
          <h2 className="text-[13px] font-medium text-muted/70 mb-3">
            Pending invitations ({invitations.length})
          </h2>
          <div className="bg-white dark:bg-default/30 border border-border/50 rounded-2xl overflow-hidden">
            {/* Table Header */}
            <div className="grid grid-cols-[1fr_80px_100px_100px_40px] gap-4 px-4 py-2.5 bg-default/30 border-b border-border/40 text-[11px] font-medium text-muted/70 uppercase tracking-wider">
              <span>Email</span>
              <span>Role</span>
              <span>Sent</span>
              <span>Expires</span>
              <span></span>
            </div>

            {/* Table Body */}
            <div className="divide-y divide-border/30">
              {invitations.map((invite) => (
                <div
                  key={invite.id}
                  className="group grid grid-cols-[1fr_80px_100px_100px_40px] gap-4 items-center px-4 py-3 hover:bg-default/20 transition-colors"
                >
                  {/* Email */}
                  <div className="flex items-center gap-2.5 min-w-0">
                    <div className="w-7 h-7 rounded-lg bg-default/60 flex items-center justify-center shrink-0">
                      <IconEmail1 className="w-3.5 h-3.5 text-muted/50" />
                    </div>
                    <span className="font-medium text-[13px] truncate">{invite.email}</span>
                  </div>

                  {/* Role */}
                  <Badge className="text-[10px] border-0 bg-default text-muted capitalize w-fit">
                    {invite.role}
                  </Badge>

                  {/* Sent */}
                  <span className="text-[11px] text-muted/60">
                    {formatDistanceToNow(new Date(invite.created_at), { addSuffix: true })}
                  </span>

                  {/* Expires */}
                  <span className="text-[11px] text-muted/60 flex items-center gap-1">
                    <IconClock className="w-3 h-3" />
                    {formatDistanceToNow(new Date(invite.expires_at), { addSuffix: true })}
                  </span>

                  {/* Cancel */}
                  <div className="flex justify-end">
                    <button
                      onClick={() => handleCancelInvitation(invite.id)}
                      disabled={cancellingInvite === invite.id}
                      className="opacity-0 group-hover:opacity-100 text-muted/50 hover:text-red-500 transition-all disabled:opacity-50"
                    >
                      {cancellingInvite === invite.id ? (
                        <IconLoader className="w-3.5 h-3.5 animate-spin" />
                      ) : (
                        <IconCircleX className="w-3.5 h-3.5" />
                      )}
                    </button>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}

      {/* Members Table */}
      <div>
        {members.length === 0 ? (
          <div className="border border-dashed border-border/60 rounded-2xl py-16 text-center">
            <div className="w-12 h-12 rounded-2xl bg-default/60 flex items-center justify-center mx-auto mb-4">
              <IconPeople className="w-5 h-5 text-muted/50" />
            </div>
            <p className="font-medium text-[14px] mb-1">No members yet</p>
            <p className="text-muted/60 text-[13px] mb-4">
              Invite people to collaborate on this workspace
            </p>
            <InviteMemberButton onSuccess={fetchMembers} />
          </div>
        ) : (
          <div className="bg-white dark:bg-default/30 border border-border/50 rounded-2xl overflow-hidden">
            {/* Table Header */}
            <div className="grid grid-cols-[1fr_80px_120px_40px] gap-4 px-4 py-2.5 bg-default/30 border-b border-border/40 text-[11px] font-medium text-muted/70 uppercase tracking-wider">
              <span>Member</span>
              <span>Role</span>
              <span>Joined</span>
              <span></span>
            </div>

            {/* Table Body */}
            <div className="divide-y divide-border/30">
              {members.map((member) => {
                const isCurrentUser = member.email === currentUser?.email
                const displayName = member.name || member.email?.split('@')[0] || 'User'

                return (
                  <div
                    key={member.id}
                    className="group grid grid-cols-[1fr_80px_120px_40px] gap-4 items-center px-4 py-3 hover:bg-default/20 transition-colors"
                  >
                    {/* Member */}
                    <div className="flex items-center gap-2.5 min-w-0">
                      <Avatar className="h-7 w-7 shrink-0">
                        {member.avatar && <AvatarImage src={member.avatar} />}
                        <AvatarFallback className="bg-accent/8 text-accent/70 text-[10px]">
                          {getInitials(displayName)}
                        </AvatarFallback>
                      </Avatar>
                      <div className="min-w-0">
                        <p className="font-medium text-[13px] truncate">
                          {displayName}
                          {isCurrentUser && <span className="text-muted/50 ml-1">(you)</span>}
                        </p>
                        <p className="text-[11px] text-muted/50 truncate">{member.email}</p>
                      </div>
                    </div>

                    {/* Role */}
                    <Badge className={`text-[10px] border-0 capitalize w-fit ${getRoleBadgeClass(member.role)}`}>
                      {member.role}
                    </Badge>

                    {/* Joined */}
                    <span className="text-[11px] text-muted/60">
                      {member.joinedAt ? formatDistanceToNow(new Date(member.joinedAt), { addSuffix: true }) : 'Unknown'}
                    </span>

                    {/* Actions */}
                    <div className="flex justify-end">
                      {!isCurrentUser && member.role !== 'owner' && (
                        <DropdownMenu>
                          <DropdownMenuTrigger asChild>
                            <button
                              className="opacity-0 group-hover:opacity-100 text-muted/50 hover:text-foreground transition-all"
                              disabled={removingMember === member.id || updatingRole === member.id}
                            >
                              <IconDotGrid1x3Vertical className="w-3.5 h-3.5" />
                            </button>
                          </DropdownMenuTrigger>
                          <DropdownMenuContent align="end" className="w-48">
                            {member.role === 'member' ? (
                              <DropdownMenuItem
                                onClick={() => handleUpdateRole(member.id, 'admin')}
                                disabled={updatingRole === member.id}
                              >
                                <IconShieldCheck className="w-4 h-4 mr-2" />
                                Make admin
                              </DropdownMenuItem>
                            ) : (
                              <DropdownMenuItem
                                onClick={() => handleUpdateRole(member.id, 'member')}
                                disabled={updatingRole === member.id}
                              >
                                <IconUser className="w-4 h-4 mr-2" />
                                Make member
                              </DropdownMenuItem>
                            )}
                            <DropdownMenuSeparator />
                            <DropdownMenuItem
                              onClick={() => setMemberToRemove(member)}
                              className="text-danger focus:text-danger"
                            >
                              <IconUserRemove className="w-4 h-4 mr-2" />
                              Remove from workspace
                            </DropdownMenuItem>
                          </DropdownMenuContent>
                        </DropdownMenu>
                      )}
                    </div>
                  </div>
                )
              })}
            </div>
          </div>
        )}
      </div>

      {/* Remove Member Confirmation Modal */}
      <Dialog open={!!memberToRemove} onOpenChange={(open) => !open && setMemberToRemove(null)}>
        <DialogContent className="sm:max-w-md p-5">
          <DialogHeader>
            <DialogTitle>Remove member</DialogTitle>
            <DialogDescription className="pt-1">
              Are you sure you want to remove <span className="font-medium text-foreground">{memberToRemove?.name || memberToRemove?.email}</span> from this workspace? They will lose access to all forms and data.
            </DialogDescription>
          </DialogHeader>
          <DialogFooter className="pt-2">
            <Button variant="outline" size="sm" onClick={() => setMemberToRemove(null)}>
              Cancel
            </Button>
            <Button
              variant="destructive"
              size="sm"
              disabled={!!removingMember}
              onClick={handleRemoveMember}
            >
              {removingMember ? 'Removing...' : 'Remove member'}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  )
}
