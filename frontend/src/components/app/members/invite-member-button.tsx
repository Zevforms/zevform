'use client'

import { useState } from 'react'
import { Button } from '@/components/ui/button'
import { InviteMemberModal } from './invite-member-modal'

interface InviteMemberButtonProps {
  onSuccess?: () => void
}

export function InviteMemberButton({ onSuccess }: InviteMemberButtonProps) {
  const [open, setOpen] = useState(false)

  return (
    <>
      <Button size="sm" className="h-8 text-[12px]" onClick={() => setOpen(true)}>
        Invite members
      </Button>
      <InviteMemberModal open={open} onOpenChange={setOpen} onSuccess={onSuccess} />
    </>
  )
}
