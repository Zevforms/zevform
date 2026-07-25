'use client'

import { useState, useEffect } from 'react'
import { useRouter } from 'next/navigation'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
  DialogFooter,
} from '@/components/ui/dialog'
import { IconGlobe, IconPlusLarge, IconClipboard, IconTrashCan, IconCircleCheck, IconCircleX, IconArrowRotateClockwise, IconChainLink1 as LinkIcon, IconLock, IconDotGrid1x3Vertical } from '@central-icons-react/round-outlined-radius-3-stroke-1.5'
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu'
import { toast, Table } from '@heroui/react'
import { PrettyUrls } from '@/components/app/domains/pretty-urls'
import { usePlanAccess } from '@/lib/use-plan-access'
import { PageLoader } from '@/components/ui/page-loader'
import type { Domain, Form } from '@/types/database'
import { apiFetch } from '@/lib/api'
import { useWorkspace } from '@/store/workspace'

interface DNSRecord {
  name: string
  type: string
  value: string
}

interface DomainData {
  id: string
  domain: string
  status: 'pending' | 'verified' | 'failed'
  verification_token: string
  sslReady?: boolean
  acm_status?: string
  acm_certificate_arn?: string
  cname_target?: string
  dns_records?: DNSRecord[]
  created_at: string
}

type DomainMode = 'choose' | 'subdomain' | 'custom'

export default function DomainsPage() {
  const router = useRouter()
  const { plan, isLoading: planLoading } = usePlanAccess()
  const { activeWorkspace, isLoading: wsLoading } = useWorkspace()
  const workspaceId = activeWorkspace?.id || null
  const workspaceSlug = activeWorkspace?.slug || null
  const [domains, setDomains] = useState<DomainData[]>([])
  const [forms, setForms] = useState<Form[]>([])
  const [loadingDomains, setLoadingDomains] = useState(true)
  const [newDomain, setNewDomain] = useState('')
  const [subdomainName, setSubdomainName] = useState('')
  const [addingDomain, setAddingDomain] = useState(false)
  const [verifyingDomain, setVerifyingDomain] = useState<string | null>(null)
  const [deletingDomain, setDeletingDomain] = useState<string | null>(null)
  const [manageUrlsDomain, setManageUrlsDomain] = useState<{ id: string; domain: string } | null>(null)
  const [createModalOpen, setCreateModalOpen] = useState(false)
  const [deleteConfirmDomain, setDeleteConfirmDomain] = useState<DomainData | null>(null)
  const [domainMode, setDomainMode] = useState<DomainMode>('choose')

  const isPro = plan === 'pro' || plan === 'enterprise'
  const isFree = !isPro
  const maxDomains = isFree ? 1 : Infinity
  const canAddMore = domains.length < maxDomains

  const hasSubdomain = domains.some(d => d.domain.endsWith('.zevform.com'))

  useEffect(() => {
    if (wsLoading || !workspaceId) return

    async function loadData() {
      setLoadingDomains(true)
      try {
        const domainsRes = await apiFetch(`/api/workspaces/${workspaceId}/domains`)
        if (domainsRes.ok) {
          const domainsData = await domainsRes.json()
          setDomains(domainsData.domains || [])
        }

        const formsRes = await apiFetch(`/api/forms?workspace_id=${workspaceId}`)
        if (formsRes.ok) {
          const formsData = await formsRes.json()
          setForms(Array.isArray(formsData) ? formsData : formsData.forms || [])
        }
      } catch (error) {
        console.error('Failed to load domains:', error)
      } finally {
        setLoadingDomains(false)
      }
    }
    loadData()
  }, [workspaceId, wsLoading])

  const handleAddDomain = async (domainToAdd?: string) => {
    const domain = domainToAdd || newDomain.trim()
    if (!workspaceId || !domain) return

    if (!canAddMore) {
      toast.danger('Upgrade to Pro for unlimited custom domains')
      return
    }

    setAddingDomain(true)
    try {
      const response = await apiFetch(`/api/workspaces/${workspaceId}/domains`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ domain }),
      })

      if (response.ok) {
        const data = await response.json()
        const newDomainData = data.domain || data
        // Merge dns_records from the response into the domain data
        if (data.dns_records) {
          newDomainData.dns_records = data.dns_records
        }
        setDomains([...domains, newDomainData])
        setNewDomain('')
        setCreateModalOpen(false)
        setDomainMode('choose')
        const isSubdomain = domain.endsWith('.zevform.com')
        toast.success(isSubdomain ? 'Subdomain activated!' : 'Domain added! Configure DNS to verify.')
      } else {
        const data = await response.json()
        toast.danger(data.error || 'Failed to add domain')
      }
    } catch {
      toast.danger('Something went wrong')
    } finally {
      setAddingDomain(false)
    }
  }

  const handleVerifyDomain = async (domainId: string) => {
    if (!workspaceId) return

    setVerifyingDomain(domainId)
    try {
      const response = await apiFetch(`/api/workspaces/${workspaceId}/domains/${domainId}/verify`, {
        method: 'POST',
      })

      if (response.ok) {
        const data = await response.json()
        if (data.verified) {
          setDomains(domains.map(d => d.id === domainId ? { ...d, status: 'verified' as const, acm_status: data.ssl_status } : d))
          toast.success('Domain verified!')
        } else {
          // Update domain with latest DNS records and status
          setDomains(domains.map(d => d.id === domainId ? {
            ...d,
            dns_records: data.dns_records || d.dns_records,
            acm_status: data.ssl_status,
          } : d))
          const msgs = data.messages?.join('. ') || 'DNS verification pending. Please check your DNS records.'
          toast.danger(msgs)
        }
      } else {
        toast.danger('Verification failed')
      }
    } catch {
      toast.danger('Something went wrong')
    } finally {
      setVerifyingDomain(null)
    }
  }

  const handleDeleteDomain = async (domainId: string) => {
    if (!workspaceId) return

    setDeletingDomain(domainId)
    try {
      const response = await apiFetch(`/api/workspaces/${workspaceId}/domains/${domainId}`, {
        method: 'DELETE',
      })

      if (response.ok) {
        setDomains(domains.filter(d => d.id !== domainId))
        toast.success('Domain removed')
      } else {
        toast.danger('Failed to remove domain')
      }
    } catch {
      toast.danger('Something went wrong')
    } finally {
      setDeletingDomain(null)
    }
  }

  const getStatusBadge = (status: string) => {
    switch (status) {
      case 'verified':
        return (
          <span className="inline-flex items-center gap-1 text-[10px] font-medium text-emerald-600 bg-emerald-50 dark:bg-emerald-900/30 dark:text-emerald-400 px-1.5 py-0.5 rounded">
            <IconCircleCheck className="w-3 h-3" />
            Verified
          </span>
        )
      case 'failed':
        return (
          <span className="inline-flex items-center gap-1 text-[10px] font-medium text-red-600 bg-red-50 dark:bg-red-900/30 dark:text-red-400 px-1.5 py-0.5 rounded">
            <IconCircleX className="w-3 h-3" />
            Failed
          </span>
        )
      default:
        return (
          <span className="inline-flex items-center gap-1 text-[10px] font-medium text-yellow-600 bg-yellow-50 dark:bg-yellow-900/30 dark:text-yellow-400 px-1.5 py-0.5 rounded">
            <IconArrowRotateClockwise className="w-3 h-3" />
            Pending
          </span>
        )
    }
  }

  const formatDate = (dateStr: string) => {
    const date = new Date(dateStr)
    return date.toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' })
  }

  if (loadingDomains || planLoading) {
    return <PageLoader />
  }

  return (
    <div className="space-y-8">
      {/* Header */}
      <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight">Domains</h1>
          <p className="text-[13px] text-muted/70 mt-1">
            Serve your forms on custom branded URLs
          </p>
        </div>
        <Button
          size="sm"
          className="h-8 text-[12px] gap-1.5 rounded-lg px-3"
          onClick={() => canAddMore ? setCreateModalOpen(true) : router.push('/billing')}
        >
          <IconPlusLarge className="w-3.5 h-3.5" />
          Add domain
        </Button>
      </div>

      {/* Domains Table */}
      <div>
        {domains.length === 0 ? (
          <div className="border border-dashed border-border/40 rounded-2xl py-24 text-center">
            <div className="w-12 h-12 rounded-2xl bg-default/50 flex items-center justify-center mx-auto mb-4">
              <IconGlobe className="w-5 h-5 text-muted/40" />
            </div>
            <p className="font-semibold text-[15px] mb-1">No custom domains</p>
            <p className="text-muted/60 text-[13px] mb-5">
              Add a domain to serve forms on your own branded URL
            </p>
            <Button
              size="sm"
              className="h-8 text-[12px] gap-1.5 rounded-lg px-3"
              onClick={() => setCreateModalOpen(true)}
            >
              <IconPlusLarge className="w-3.5 h-3.5" />
              Add your first domain
            </Button>
          </div>
        ) : (
          <div className="space-y-3">
            <Table>
              <Table.ScrollContainer>
                <Table.Content aria-label="Custom domains">
                  <Table.Header>
                    <Table.Column isRowHeader>Domain</Table.Column>
                    <Table.Column>Status</Table.Column>
                    <Table.Column>Added</Table.Column>
                    <Table.Column> </Table.Column>
                  </Table.Header>
                  <Table.Body>
                    {domains.map((domain) => (
                      <Table.Row key={domain.id} id={domain.id}>
                        <Table.Cell>
                          <div className="flex items-center gap-2 min-w-0">
                            <IconGlobe className="w-4 h-4 shrink-0 text-muted" />
                            <span className="font-medium truncate">{domain.domain}</span>
                            {domain.domain.endsWith('.zevform.com') && (
                              <span className="text-[10px] font-medium text-violet-600 bg-violet-50 dark:bg-violet-900/30 dark:text-violet-400 px-1.5 py-0.5 rounded">
                                Subdomain
                              </span>
                            )}
                          </div>
                        </Table.Cell>
                        <Table.Cell>
                          <div className="flex items-center gap-2">
                            {getStatusBadge(domain.status)}
                            {domain.status === 'verified' && (domain.acm_status === 'ISSUED' || domain.sslReady !== false) && (
                              <span className="inline-flex items-center gap-1 text-[10px] font-medium text-accent-soft-foreground bg-accent-soft px-1.5 py-0.5 rounded">
                                <IconLock className="w-3 h-3" />
                                SSL
                              </span>
                            )}
                          </div>
                        </Table.Cell>
                        <Table.Cell>{formatDate(domain.created_at)}</Table.Cell>
                        <Table.Cell>
                          <DropdownMenu>
                            <DropdownMenuTrigger asChild>
                              <Button variant="ghost" size="icon" className="h-7 w-7">
                                <IconDotGrid1x3Vertical className="h-4 w-4" />
                              </Button>
                            </DropdownMenuTrigger>
                            <DropdownMenuContent align="end" className="w-44">
                              {domain.status === 'verified' && (
                                <DropdownMenuItem
                                  onClick={() => setManageUrlsDomain({ id: domain.id, domain: domain.domain })}
                                  className="cursor-pointer text-[12px]"
                                >
                                  <LinkIcon className="mr-2 h-3.5 w-3.5" />
                                  Manage URLs
                                </DropdownMenuItem>
                              )}
                              {domain.status !== 'verified' && (
                                <DropdownMenuItem
                                  onClick={() => handleVerifyDomain(domain.id)}
                                  disabled={verifyingDomain === domain.id}
                                  className="cursor-pointer text-[12px]"
                                >
                                  <IconArrowRotateClockwise className="mr-2 h-3.5 w-3.5" />
                                  Verify domain
                                </DropdownMenuItem>
                              )}
                              <DropdownMenuItem
                                onClick={() => {
                                  navigator.clipboard.writeText(domain.domain)
                                  toast.success('Domain copied')
                                }}
                                className="cursor-pointer text-[12px]"
                              >
                                <IconClipboard className="mr-2 h-3.5 w-3.5" />
                                Copy domain
                              </DropdownMenuItem>
                              <DropdownMenuSeparator />
                              <DropdownMenuItem
                                onClick={() => setDeleteConfirmDomain(domain)}
                                disabled={!!deletingDomain}
                                className="text-danger focus:text-danger cursor-pointer text-[12px]"
                              >
                                <IconTrashCan className="mr-2 h-3.5 w-3.5" />
                                Remove domain
                              </DropdownMenuItem>
                            </DropdownMenuContent>
                          </DropdownMenu>
                        </Table.Cell>
                      </Table.Row>
                    ))}
                  </Table.Body>
                </Table.Content>
              </Table.ScrollContainer>
            </Table>

            {/* DNS setup for pending custom domains */}
            {domains.filter(d => d.status !== 'verified' && !d.domain.endsWith('.zevform.com')).map((domain) => (
              <div key={`dns-${domain.id}`} className="border border-border/40 rounded-2xl overflow-hidden bg-white dark:bg-surface">
                <div className="px-4 py-3">
                    <p className="text-[11px] font-medium text-muted/50 mb-2">Add these DNS records to verify <span className="font-mono text-foreground/70">{domain.domain}</span>:</p>
                      <div className="space-y-1.5 text-[10px]">
                        {/* ACM SSL validation CNAME records */}
                        {domain.dns_records?.filter(r => r.type === 'CNAME' && r.name !== domain.domain).map((record, idx) => (
                          <div key={`acm-${idx}`} className="flex items-center gap-2 font-mono bg-default/30 rounded-md px-2.5 py-1.5">
                            <span className="text-muted/60 w-12">{record.type}</span>
                            <span className="text-muted/60 w-auto max-w-37.5 truncate">{record.name}</span>
                            <span className="text-muted/40">→</span>
                            <span className="flex-1 truncate">{record.value}</span>
                            <button 
                              onClick={() => { navigator.clipboard.writeText(record.value); toast.success('Copied') }} 
                              className="text-muted/40 hover:text-foreground transition-colors"
                            >
                              <IconClipboard className="w-3 h-3" />
                            </button>
                          </div>
                        ))}
                        {/* Domain routing CNAME */}
                        <div className="flex items-center gap-2 font-mono bg-default/30 rounded-md px-2.5 py-1.5">
                          <span className="text-muted/60 w-12">CNAME</span>
                          <span className="text-muted/60 w-auto">{domain.domain}</span>
                          <span className="text-muted/40">→</span>
                          <span className="flex-1">{domain.cname_target || 'd37d8tytwxih1k.cloudfront.net'}</span>
                          <button 
                            onClick={() => { navigator.clipboard.writeText(domain.cname_target || 'd37d8tytwxih1k.cloudfront.net'); toast.success('Copied') }} 
                            className="text-muted/40 hover:text-foreground transition-colors"
                          >
                            <IconClipboard className="w-3 h-3" />
                          </button>
                        </div>
                        {/* TXT verification fallback */}
                        <div className="flex items-center gap-2 font-mono bg-default/30 rounded-md px-2.5 py-1.5">
                          <span className="text-muted/60 w-12">TXT</span>
                          <span className="text-muted/60 w-16 truncate">_zevform</span>
                          <span className="flex-1 truncate">{domain.verification_token}</span>
                          <button 
                            onClick={() => { navigator.clipboard.writeText(domain.verification_token); toast.success('Copied') }} 
                            className="text-muted/40 hover:text-foreground transition-colors"
                          >
                            <IconClipboard className="w-3 h-3" />
                          </button>
                        </div>
                      </div>
                      {domain.acm_status && domain.acm_status !== 'ISSUED' && (
                        <p className="text-[10px] text-amber-500/70 mt-2">
                          SSL Certificate: {domain.acm_status.replace(/_/g, ' ').toLowerCase()}
                        </p>
                      )}
                      <p className="text-[10px] text-muted/40 mt-1">
                        DNS changes can take up to 48 hours to propagate.
                      </p>
                </div>
              </div>
            ))}

          </div>
        )}
      </div>

      {/* Add Domain Modal */}
      <Dialog open={createModalOpen} onOpenChange={(open) => { setCreateModalOpen(open); if (!open) { setDomainMode('choose'); setNewDomain(''); setSubdomainName('') } }}>
        <DialogContent className="sm:max-w-md p-4">
          {domainMode === 'choose' && (
            <>
              <DialogHeader className="space-y-0.5">
                <DialogTitle>Add domain</DialogTitle>
                <DialogDescription>
                  Choose how you want to connect a domain to your forms.
                </DialogDescription>
              </DialogHeader>
              <div className="grid gap-2 py-2">
                {!hasSubdomain && (
                  <button
                    className="flex items-start gap-3 rounded-xl border border-border/40 p-3 text-left hover:bg-default/30 transition-colors"
                    onClick={() => { setDomainMode('subdomain'); setSubdomainName(workspaceSlug || '') }}
                  >
                    <div className="w-8 h-8 rounded-lg bg-violet-50 dark:bg-violet-900/30 flex items-center justify-center shrink-0 mt-0.5">
                      <IconGlobe className="w-4 h-4 text-violet-600 dark:text-violet-400" />
                    </div>
                    <div>
                      <p className="text-[13px] font-medium">Free subdomain</p>
                      <p className="text-[11px] text-muted/60 mt-0.5">
                        Get a yourname.zevform.com subdomain — instant setup, no DNS needed
                      </p>
                    </div>
                  </button>
                )}
                <button
                  className="flex items-start gap-3 rounded-xl border border-border/40 p-3 text-left hover:bg-default/30 transition-colors"
                  onClick={() => isPro ? setDomainMode('custom') : router.push('/billing')}
                >
                  <div className="w-8 h-8 rounded-lg bg-accent/8 flex items-center justify-center shrink-0 mt-0.5">
                    <LinkIcon className="w-4 h-4 text-accent/70" />
                  </div>
                  <div>
                    <p className="text-[13px] font-medium flex items-center gap-1.5">
                      Custom domain
                      {isFree && (
                        <span className="text-[10px] font-medium text-amber-600 bg-amber-50 dark:bg-amber-900/30 dark:text-amber-400 px-1.5 py-0.5 rounded">
                          Pro
                        </span>
                      )}
                    </p>
                    <p className="text-[11px] text-muted/60 mt-0.5">
                      {isFree
                        ? 'Upgrade to Pro to use your own domain like forms.yourdomain.com'
                        : 'Use your own domain like forms.yourdomain.com — requires DNS setup'}
                    </p>
                  </div>
                </button>
              </div>
            </>
          )}

          {domainMode === 'subdomain' && (
            <>
              <DialogHeader className="space-y-0.5">
                <DialogTitle>Choose your subdomain</DialogTitle>
                <DialogDescription>
                  Pick a name for your free zevform.com subdomain.
                </DialogDescription>
              </DialogHeader>
              <div className="py-2">
                <div className="flex items-center gap-0 rounded-md border border-border overflow-hidden focus-within:ring-2 focus-within:ring-focus focus-within:ring-offset-2">
                  <Input
                    className="border-0 focus-visible:ring-0 focus-visible:ring-offset-0 rounded-none"
                    placeholder="yourname"
                    value={subdomainName}
                    onChange={(e) => setSubdomainName(e.target.value.toLowerCase().replace(/[^a-z0-9-]/g, ''))}
                    onKeyDown={(e) => e.key === 'Enter' && subdomainName.trim() && handleAddDomain(`${subdomainName.trim()}.zevform.com`)}
                    autoFocus
                  />
                  <span className="text-[13px] text-muted bg-default/50 px-3 py-2 border-l border-border whitespace-nowrap">.zevform.com</span>
                </div>
                {subdomainName && (
                  <p className="text-[11px] text-muted/60 mt-2">
                    Your forms will be available at <span className="font-medium text-foreground">{subdomainName}.zevform.com</span>
                  </p>
                )}
              </div>
              <DialogFooter>
                <Button variant="outline" size="sm" onClick={() => setDomainMode('choose')}>
                  Back
                </Button>
                <Button
                  size="sm"
                  onClick={() => handleAddDomain(`${subdomainName.trim()}.zevform.com`)}
                  disabled={addingDomain || !subdomainName.trim()}
                >
                  {addingDomain ? 'Creating...' : 'Create subdomain'}
                </Button>
              </DialogFooter>
            </>
          )}

          {domainMode === 'custom' && (
            <>
              <DialogHeader className="space-y-0.5">
                <DialogTitle>Add custom domain</DialogTitle>
                <DialogDescription>
                  Enter your domain to serve forms on a branded URL.
                </DialogDescription>
              </DialogHeader>
              <div className="py-2">
                <Input
                  placeholder="forms.yourdomain.com"
                  value={newDomain}
                  onChange={(e) => setNewDomain(e.target.value)}
                  onKeyDown={(e) => e.key === 'Enter' && handleAddDomain()}
                  autoFocus
                />
              </div>
              <DialogFooter>
                <Button variant="outline" size="sm" onClick={() => setDomainMode('choose')}>
                  Back
                </Button>
                <Button
                  size="sm"
                  onClick={() => handleAddDomain()}
                  disabled={addingDomain || !newDomain.trim()}
                >
                  {addingDomain ? 'Adding...' : 'Add domain'}
                </Button>
              </DialogFooter>
            </>
          )}
        </DialogContent>
      </Dialog>

      {/* Delete Confirmation Modal */}
      <Dialog open={!!deleteConfirmDomain} onOpenChange={(open) => !open && setDeleteConfirmDomain(null)}>
        <DialogContent className="sm:max-w-md p-5">
          <DialogHeader>
            <DialogTitle>Remove domain</DialogTitle>
            <DialogDescription className="pt-1">
              Are you sure you want to remove <span className="font-medium text-foreground">{deleteConfirmDomain?.domain}</span>? Forms using this domain will no longer be accessible.
            </DialogDescription>
          </DialogHeader>
          <DialogFooter className="pt-2">
            <Button variant="outline" size="sm" onClick={() => setDeleteConfirmDomain(null)}>
              Cancel
            </Button>
            <Button
              variant="destructive"
              size="sm"
              disabled={!!deletingDomain}
              onClick={async () => {
                if (deleteConfirmDomain) {
                  await handleDeleteDomain(deleteConfirmDomain.id)
                  setDeleteConfirmDomain(null)
                }
              }}
            >
              {deletingDomain ? 'Removing...' : 'Remove domain'}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Manage URLs Dialog */}
      <Dialog open={!!manageUrlsDomain} onOpenChange={() => setManageUrlsDomain(null)}>
        <DialogContent className="sm:max-w-xl p-4">
          <DialogHeader className="space-y-0.5">
            <DialogTitle>Manage URLs</DialogTitle>
            <DialogDescription>
              Create pretty URLs for your forms on <span className="font-medium text-foreground">{manageUrlsDomain?.domain}</span>
            </DialogDescription>
          </DialogHeader>
          
          <div className="py-2">
            {manageUrlsDomain && (
              <PrettyUrls 
                domain={{ id: manageUrlsDomain.id, domain: manageUrlsDomain.domain } as Domain} 
                forms={forms} 
              />
            )}
          </div>
          
          <DialogFooter>
            <Button
              variant="outline"
              size="sm"
              onClick={() => setManageUrlsDomain(null)}
            >
              Close
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  )
}
