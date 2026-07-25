'use client'

import { useState, useEffect } from 'react'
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
import { IconPlusLarge, IconClipboard, IconTrashCan, IconEyeOpen, IconEyeSlash, IconKeyhole, IconCheckmark1, IconCircleInfo } from '@central-icons-react/round-outlined-radius-3-stroke-1.5'
import { PageLoader } from '@/components/ui/page-loader'
import { toast, Table } from '@heroui/react'
import { apiFetch } from '@/lib/api'
import { useWorkspace } from '@/store/workspace'

interface ApiKey {
  id: string
  name: string
  key: string
  created_at: string
  last_used: string | null
}

export default function ApiPage() {
  const { activeWorkspace, isLoading: wsLoading } = useWorkspace()
  const workspaceId = activeWorkspace?.id || null
  const [apiKeys, setApiKeys] = useState<ApiKey[]>([])
  const [loading, setLoading] = useState(true)
  const [newKeyName, setNewKeyName] = useState('')
  const [creatingApiKey, setCreatingApiKey] = useState(false)
  const [deletingApiKey, setDeletingApiKey] = useState<string | null>(null)
  const [revealedKeys, setRevealedKeys] = useState<Set<string>>(new Set())
  const [createModalOpen, setCreateModalOpen] = useState(false)
  const [newlyCreatedKey, setNewlyCreatedKey] = useState<ApiKey | null>(null)
  const [deleteConfirmKey, setDeleteConfirmKey] = useState<ApiKey | null>(null)

  useEffect(() => {
    if (wsLoading || !workspaceId) return

    async function loadData() {
      setLoading(true)
      try {
        const keysRes = await apiFetch(`/api/workspaces/${workspaceId}/api-keys`)
        if (keysRes.ok) {
          const keysData = await keysRes.json()
          setApiKeys(keysData.apiKeys || [])
        }
      } catch (error) {
        console.error('Failed to load API keys:', error)
      } finally {
        setLoading(false)
      }
    }
    loadData()
  }, [workspaceId, wsLoading])

  const toggleReveal = (id: string) => {
    setRevealedKeys(prev => {
      const next = new Set(prev)
      if (next.has(id)) next.delete(id)
      else next.add(id)
      return next
    })
  }

  const handleCreateApiKey = async () => {
    if (!workspaceId || !newKeyName.trim()) return
    setCreatingApiKey(true)
    try {
      const response = await apiFetch(`/api/workspaces/${workspaceId}/api-keys`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ name: newKeyName.trim() }),
      })
      if (response.ok) {
        const data = await response.json()
        setApiKeys(prev => [...prev, data.apiKey])
        setNewKeyName('')
        setCreateModalOpen(false)
        setNewlyCreatedKey(data.apiKey)
      } else {
        const data = await response.json()
        toast.danger(data.error || 'Failed to create API key')
      }
    } catch {
      toast.danger('Something went wrong')
    } finally {
      setCreatingApiKey(false)
    }
  }

  const handleDeleteApiKey = async (keyId: string) => {
    if (!workspaceId) return
    setDeletingApiKey(keyId)
    try {
      const response = await apiFetch(`/api/workspaces/${workspaceId}/api-keys/${keyId}`, {
        method: 'DELETE',
      })
      if (response.ok) {
        setApiKeys(prev => prev.filter(k => k.id !== keyId))
        toast.success('API key revoked')
      } else {
        toast.danger('Failed to delete API key')
      }
    } catch {
      toast.danger('Something went wrong')
    } finally {
      setDeletingApiKey(null)
    }
  }

  const copyToClipboard = (text: string) => {
    navigator.clipboard.writeText(text)
    toast.success('Copied to clipboard')
  }

  const formatDate = (dateStr: string) => {
    const date = new Date(dateStr)
    return date.toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' })
  }

  const timeAgo = (dateStr: string | null) => {
    if (!dateStr) return 'Never'
    const ms = Date.now() - new Date(dateStr).getTime()
    const mins = Math.floor(ms / 60000)
    if (mins < 1) return 'Just now'
    if (mins < 60) return `${mins}m ago`
    const hrs = Math.floor(mins / 60)
    if (hrs < 24) return `${hrs}h ago`
    const days = Math.floor(hrs / 24)
    if (days < 30) return `${days}d ago`
    return formatDate(dateStr)
  }

  if (loading) {
    return <PageLoader />
  }

  return (
    <div className="space-y-8">
      {/* Header */}
      <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight">API</h1>
          <p className="text-[13px] text-muted/70 mt-1">
            Manage keys and integrate with the Zevform API
          </p>
        </div>
        <Button
          size="sm"
          className="h-8 text-[12px] gap-1.5 rounded-lg px-3"
          onClick={() => setCreateModalOpen(true)}
        >
          <IconPlusLarge className="w-3.5 h-3.5" />
          Create key
        </Button>
      </div>

      {/* Keys Table */}
      <div>
        {apiKeys.length === 0 ? (
          <div className="border border-dashed border-border/40 rounded-2xl py-24 text-center">
            <div className="w-12 h-12 rounded-2xl bg-default/50 flex items-center justify-center mx-auto mb-4">
              <IconKeyhole className="w-5 h-5 text-muted/40" />
            </div>
            <p className="font-semibold text-[15px] mb-1">No API keys</p>
            <p className="text-muted/60 text-[13px] mb-5">
              Create a key to start using the API
            </p>
            <Button
              size="sm"
              className="h-8 text-[12px] gap-1.5 rounded-lg px-3"
              onClick={() => setCreateModalOpen(true)}
            >
              <IconPlusLarge className="w-3.5 h-3.5" />
              Create your first key
            </Button>
          </div>
        ) : (
          <Table>
            <Table.ScrollContainer>
              <Table.Content aria-label="API keys">
                <Table.Header>
                  <Table.Column isRowHeader>Name</Table.Column>
                  <Table.Column>Key</Table.Column>
                  <Table.Column>Created</Table.Column>
                  <Table.Column>Last used</Table.Column>
                  <Table.Column> </Table.Column>
                </Table.Header>
                <Table.Body>
                  {apiKeys.map((apiKey) => (
                    <Table.Row key={apiKey.id} id={apiKey.id}>
                      <Table.Cell>
                        <div className="flex items-center gap-2 min-w-0">
                          <IconKeyhole className="w-4 h-4 shrink-0 text-muted" />
                          <span className="font-medium truncate">{apiKey.name}</span>
                        </div>
                      </Table.Cell>
                      <Table.Cell>
                        <div className="flex items-center gap-1.5 min-w-0">
                          <code className="text-xs font-mono bg-default/40 px-2 py-1 rounded-md truncate">
                            {revealedKeys.has(apiKey.id)
                              ? apiKey.key
                              : `${apiKey.key.slice(0, 12)}${'•'.repeat(8)}`}
                          </code>
                          <button
                            onClick={() => toggleReveal(apiKey.id)}
                            className="text-muted/50 hover:text-foreground transition-colors shrink-0"
                          >
                            {revealedKeys.has(apiKey.id) ? (
                              <IconEyeSlash className="w-3.5 h-3.5" />
                            ) : (
                              <IconEyeOpen className="w-3.5 h-3.5" />
                            )}
                          </button>
                          <button
                            onClick={() => copyToClipboard(apiKey.key)}
                            className="text-muted/50 hover:text-foreground transition-colors shrink-0"
                          >
                            <IconClipboard className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      </Table.Cell>
                      <Table.Cell>{formatDate(apiKey.created_at)}</Table.Cell>
                      <Table.Cell>{timeAgo(apiKey.last_used)}</Table.Cell>
                      <Table.Cell>
                        <button
                          onClick={() => setDeleteConfirmKey(apiKey)}
                          disabled={deletingApiKey === apiKey.id}
                          className="text-muted/50 hover:text-danger transition-colors disabled:opacity-50"
                        >
                          <IconTrashCan className="w-3.5 h-3.5" />
                        </button>
                      </Table.Cell>
                    </Table.Row>
                  ))}
                </Table.Body>
              </Table.Content>
            </Table.ScrollContainer>
          </Table>
        )}
      </div>

      {/* Create Key Modal */}
      <Dialog open={createModalOpen} onOpenChange={setCreateModalOpen}>
        <DialogContent className="sm:max-w-md p-4">
          <DialogHeader>
            <DialogTitle>Create API key</DialogTitle>
            <DialogDescription>
              Give your key a name to identify it later. The full key will be shown once after creation.
            </DialogDescription>
          </DialogHeader>
          <div className="py-2">
            <Input
              placeholder="e.g. Production, Staging, CI/CD"
              value={newKeyName}
              onChange={(e) => setNewKeyName(e.target.value)}
              onKeyDown={(e) => e.key === 'Enter' && handleCreateApiKey()}
              autoFocus
            />
          </div>
          <DialogFooter>
            <Button variant="outline" size="sm" onClick={() => setCreateModalOpen(false)}>
              Cancel
            </Button>
            <Button
              size="sm"
              onClick={handleCreateApiKey}
              disabled={creatingApiKey || !newKeyName.trim()}
            >
              {creatingApiKey ? 'Creating...' : 'Create key'}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Delete Confirmation Modal */}
      <Dialog open={!!deleteConfirmKey} onOpenChange={(open) => !open && setDeleteConfirmKey(null)}>
        <DialogContent className="sm:max-w-md p-5">
          <DialogHeader>
            <DialogTitle>Revoke API key</DialogTitle>
            <DialogDescription className="pt-1">
              Are you sure you want to revoke <span className="font-medium text-foreground">{deleteConfirmKey?.name}</span>? Any applications using this key will lose access immediately.
            </DialogDescription>
          </DialogHeader>
          <DialogFooter className="pt-2">
            <Button variant="outline" size="sm" onClick={() => setDeleteConfirmKey(null)}>
              Cancel
            </Button>
            <Button
              variant="destructive"
              size="sm"
              disabled={!!deletingApiKey}
              onClick={async () => {
                if (deleteConfirmKey) {
                  await handleDeleteApiKey(deleteConfirmKey.id)
                  setDeleteConfirmKey(null)
                }
              }}
            >
              {deletingApiKey ? 'Revoking...' : 'Revoke key'}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Newly Created Key Modal */}
      <Dialog open={!!newlyCreatedKey} onOpenChange={(open) => !open && setNewlyCreatedKey(null)}>
        <DialogContent className="sm:max-w-lg">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2">
              <IconCheckmark1 className="w-4 h-4 text-emerald-500" />
              Key created
            </DialogTitle>
            <DialogDescription>
              Copy your API key now. For security, it won&apos;t be fully visible again.
            </DialogDescription>
          </DialogHeader>
          <div className="py-2">
            <div className="flex items-center gap-2 bg-default/40 rounded-lg px-3 py-2.5 border border-border/50">
              <code className="text-[12px] font-mono flex-1 break-all select-all">
                {newlyCreatedKey?.key}
              </code>
              <Button
                variant="ghost"
                size="icon"
                className="h-7 w-7 shrink-0"
                onClick={() => newlyCreatedKey && copyToClipboard(newlyCreatedKey.key)}
              >
                <IconClipboard className="w-3.5 h-3.5" />
              </Button>
            </div>
            <div className="flex items-start gap-2 mt-3 text-[12px] text-muted/70">
              <IconCircleInfo className="w-3.5 h-3.5 mt-0.5 shrink-0" />
              <span>Store this key securely. You won&apos;t be able to see the full key again.</span>
            </div>
          </div>
          <DialogFooter>
            <Button size="sm" onClick={() => setNewlyCreatedKey(null)}>
              Done
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  )
}
