'use client'

import { useState, useEffect } from 'react'
import { useRouter } from 'next/navigation'
import Image from 'next/image'
import { Switch } from '@/components/ui/switch'
import { Button } from '@/components/ui/button'
import { IconArrowRotateCounterClockwise, IconPencil, IconTrashCan, IconChainLink2, IconChainLink1 as LinkIcon } from '@central-icons-react/round-outlined-radius-3-stroke-1.5'
import { cn } from '@/lib/utils'
import { WebhookModal } from './webhook-modal'
import { IntegrationModal } from './integration-modal'
import type { Form, Webhook, Integration } from '@/types/database'
import { apiFetch } from '@/lib/api'

type IntegrationType = 'google-sheets' | 'notion' | 'slack' | 'discord'

interface IntegrationsViewProps {
  form: Form
}

interface ConnectedIntegration {
  id: string
  name: string
  type: string
  icon: React.ReactNode
  enabled: boolean
  warning?: string
  data?: Webhook | { id?: string; name: string; type: string; enabled: boolean }
}

interface AvailableIntegration {
  id: string
  name: string
  description: string
  icon: React.ReactNode
  soon?: boolean
}

// Integration icons using public SVGs
function GoogleSheetsIcon() {
  return (
    <div className="w-10 h-10 rounded-lg border bg-white flex items-center justify-center">
      <Image src="/sheets.svg" alt="Google Sheets" width={22} height={22} />
    </div>
  )
}

function NotionIcon() {
  return (
    <div className="w-10 h-10 rounded-lg border bg-white flex items-center justify-center">
      <Image src="/notion.svg" alt="Notion" width={22} height={22} />
    </div>
  )
}

function SlackIcon() {
  return (
    <div className="w-10 h-10 rounded-lg border bg-white flex items-center justify-center">
      <Image src="/slack.svg" alt="Slack" width={28} height={28} />
    </div>
  )
}

function DiscordIcon() {
  return (
    <div className="w-10 h-10 rounded-lg border bg-white flex items-center justify-center">
      <Image src="/discord.svg" alt="Discord" width={28} height={28} />
    </div>
  )
}

function WebhookIcon() {
  return (
    <div className="w-10 h-10 rounded-lg border bg-white flex items-center justify-center">
      <IconChainLink2 className="w-7 h-7 text-[#6366F1]" />
    </div>
  )
}

const availableIntegrations: AvailableIntegration[] = [
  {
    id: 'google-sheets',
    name: 'Google Sheets',
    description: 'Send submissions to a sheet',
    icon: <GoogleSheetsIcon />,
  },
  {
    id: 'notion',
    name: 'Notion',
    description: 'Send submissions to Notion',
    icon: <NotionIcon />,
    soon: true,
  },
  {
    id: 'slack',
    name: 'Slack',
    description: 'Send Slack messages for new submissions',
    icon: <SlackIcon />,
    soon: true,
  },
  {
    id: 'discord',
    name: 'Discord',
    description: 'Send Discord messages for new submissions',
    icon: <DiscordIcon />,
  },
  {
    id: 'webhooks',
    name: 'Webhooks',
    description: 'Send events for new submissions to HTTP endpoints',
    icon: <WebhookIcon />,
  },
]

function IntegrationCard({ integration, onConnect }: { integration: AvailableIntegration; onConnect: () => void }) {
  return (
    <div className="flex items-center justify-between px-4 py-3">
      <div className="flex items-center gap-3 min-w-0">
        <div className="shrink-0">{integration.icon}</div>
        <div className="min-w-0">
          <h3 className="text-[13px] font-medium">{integration.name}</h3>
          <p className="text-[12px] text-muted/60 mt-0.5">{integration.description}</p>
        </div>
      </div>
      {integration.soon ? (
        <span className="text-[11px] font-medium text-muted bg-default/60 px-2 py-0.5 rounded-full shrink-0">
          Soon
        </span>
      ) : (
        <Button 
          variant="outline" 
          size="sm" 
          className="h-7 text-[12px] shrink-0"
          onClick={onConnect}
        >
          Connect
        </Button>
      )}
    </div>
  )
}

export function IntegrationsView({ form }: IntegrationsViewProps) {
  const router = useRouter()
  const [webhookModalOpen, setWebhookModalOpen] = useState(false)
  const [editingWebhook, setEditingWebhook] = useState<Webhook | null>(null)
  const [integrationModalOpen, setIntegrationModalOpen] = useState(false)
  const [selectedIntegrationType, setSelectedIntegrationType] = useState<IntegrationType | null>(null)
  const [editingIntegration, setEditingIntegration] = useState<Integration | null>(null)
  
  // OAuth connected integrations
  const [oauthIntegrations, setOauthIntegrations] = useState<{
    provider: string
    name: string
    resourceName?: string
    enabled: boolean
    warning?: string
  }[]>([])

  // Get webhooks from form settings
  const webhooks = form.settings.webhooks || []
  const integrations = form.settings.integrations || []
  
  const getProviderDisplayName = (provider: string) => {
    switch (provider) {
      case 'google-sheets': return 'Google Sheets'
      case 'notion': return 'Notion'
      case 'slack': return 'Slack'
      case 'discord': return 'Discord'
      default: return provider
    }
  }

  // Fetch OAuth status for all providers
  useEffect(() => {
    const fetchOAuthStatus = async () => {
      try {
        const res = await apiFetch('/api/integrations/oauth/status')
        if (!res.ok) return
        
        const data = await res.json()
        const connected: typeof oauthIntegrations = []
        
        const providers = ['google-sheets', 'notion', 'slack', 'discord'] as const
        
        for (const provider of providers) {
          const providerStatus = data[provider]
          if (providerStatus?.connected) {
            // Find if there's a saved integration config for this provider
            const savedConfig = integrations.find(i => i.type === provider)
            connected.push({
              provider,
              name: getProviderDisplayName(provider),
              resourceName: providerStatus.email || providerStatus.workspaceName || providerStatus.teamName || providerStatus.guildName || providerStatus.username,
              enabled: savedConfig?.enabled ?? true,
              warning: undefined,
            })
          }
        }
        
        setOauthIntegrations(connected)
      } catch {
        // Ignore errors
      }
    }
    
    fetchOAuthStatus()
  }, [integrations])

  // Get icon for integration type
  const getIntegrationIcon = (type: string) => {
    switch (type) {
      case 'google-sheets':
      case 'sheets':
        return <GoogleSheetsIcon />
      case 'notion':
        return <NotionIcon />
      case 'slack':
        return <SlackIcon />
      case 'discord':
        return <DiscordIcon />
      default:
        return <NotionIcon />
    }
  }

  // Build connected integrations from webhooks, saved integrations, and OAuth connections
  const connectedIntegrations: ConnectedIntegration[] = [
    // Webhooks
    ...webhooks.map((webhook, idx) => ({
      id: webhook.id || `webhook-${idx}`,
      name: 'Webhook',
      type: 'webhook',
      icon: <WebhookIcon />,
      enabled: webhook.enabled,
      warning: undefined,
      data: webhook,
    })),
    // OAuth-connected integrations (Google Sheets, Notion, Slack, Discord)
    ...oauthIntegrations.map((oauth) => {
      const savedConfig = integrations.find(i => i.type === oauth.provider)
      return {
        id: `oauth-${oauth.provider}`,
        name: oauth.resourceName ? `${oauth.name} - ${oauth.resourceName}` : oauth.name,
        type: oauth.provider,
        icon: getIntegrationIcon(oauth.provider),
        enabled: savedConfig?.enabled ?? oauth.enabled,
        warning: oauth.warning,
        data: savedConfig || { id: `oauth-${oauth.provider}`, name: oauth.name, type: oauth.provider, enabled: oauth.enabled },
      }
    }),
    // Other saved integrations (that aren't OAuth-based)
    ...integrations
      .filter(int => !['google-sheets', 'notion', 'slack', 'discord'].includes(int.type))
      .map((int, idx) => ({
        id: int.id || `int-${idx}`,
        name: int.name,
        type: int.type,
        icon: getIntegrationIcon(int.type),
        enabled: int.enabled,
        warning: undefined,
        data: int,
      })),
  ]

  const handleConnect = (integrationId: string) => {
    if (integrationId === 'webhooks') {
      setEditingWebhook(null)
      setWebhookModalOpen(true)
    } else if (['google-sheets', 'notion', 'slack', 'discord'].includes(integrationId)) {
      // Go to intermediate connect page
      window.location.href = `/connect/${integrationId}?formId=${form.id}`
    }
  }

  const handleEditWebhook = (webhook: Webhook) => {
    setEditingWebhook(webhook)
    setWebhookModalOpen(true)
  }

  const handleEditIntegration = (integration: Integration) => {
    // Only open modal for editing (to select resource like spreadsheet/database)
    if (['google-sheets', 'notion', 'slack', 'discord'].includes(integration.type)) {
      setSelectedIntegrationType(integration.type as IntegrationType)
      setEditingIntegration(integration)
      setIntegrationModalOpen(true)
    }
  }

  const handleSaveIntegration = async (integrationData: {
    name: string
    type: IntegrationType
    config: Record<string, unknown>
    enabled: boolean
  }) => {
    const newIntegration: Integration = {
      id: editingIntegration?.id || crypto.randomUUID(),
      name: integrationData.name,
      type: integrationData.type as Integration['type'],
      config: integrationData.config,
      enabled: integrationData.enabled,
    }

    let updatedIntegrations: Integration[]
    if (editingIntegration) {
      updatedIntegrations = integrations.map(i => 
        i.id === editingIntegration.id ? newIntegration : i
      )
    } else {
      updatedIntegrations = [...integrations, newIntegration]
    }

    const response = await apiFetch(`/api/forms/${form.id}`, {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        settings: {
          ...form.settings,
          integrations: updatedIntegrations,
        },
      }),
    })

    if (!response.ok) {
      throw new Error('Failed to save integration')
    }

    router.refresh()
  }

  const handleDeleteIntegration = async (integrationId: string) => {
    if (!confirm('Are you sure you want to disconnect this integration?')) return

    // Check if this is an OAuth integration
    if (integrationId.startsWith('oauth-')) {
      const provider = integrationId.replace('oauth-', '')
      // Disconnect OAuth
      await apiFetch(`/api/integrations/oauth/status?provider=${provider}`, {
        method: 'DELETE',
      })
      // Refresh to update the list
      setOauthIntegrations(prev => prev.filter(i => i.provider !== provider))
      router.refresh()
      return
    }

    const updatedIntegrations = integrations.filter(i => i.id !== integrationId)

    const response = await apiFetch(`/api/forms/${form.id}`, {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        settings: {
          ...form.settings,
          integrations: updatedIntegrations,
        },
      }),
    })

    if (response.ok) {
      router.refresh()
    }
  }

  const handleToggleIntegration = async (integrationId: string, enabled: boolean) => {
    // For OAuth integrations, save enabled state to form settings
    if (integrationId.startsWith('oauth-')) {
      const provider = integrationId.replace('oauth-', '')
      
      // Find or create an integration config for this OAuth provider
      const existingConfig = integrations.find(i => i.type === provider)
      
      let updatedIntegrations: Integration[]
      if (existingConfig) {
        updatedIntegrations = integrations.map(i => 
          i.type === provider ? { ...i, enabled } : i
        )
      } else {
        // Create a new integration config for this OAuth provider
        updatedIntegrations = [...integrations, {
          id: crypto.randomUUID(),
          name: getProviderDisplayName(provider),
          type: provider as Integration['type'],
          config: {},
          enabled,
        }]
      }
      
      await apiFetch(`/api/forms/${form.id}`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          settings: {
            ...form.settings,
            integrations: updatedIntegrations,
          },
        }),
      })
      
      // Update local state immediately for responsiveness
      setOauthIntegrations(prev => prev.map(i => 
        i.provider === provider ? { ...i, enabled } : i
      ))
      
      router.refresh()
      return
    }
    
    const updatedIntegrations = integrations.map(i => 
      i.id === integrationId ? { ...i, enabled } : i
    )

    await apiFetch(`/api/forms/${form.id}`, {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        settings: {
          ...form.settings,
          integrations: updatedIntegrations,
        },
      }),
    })

    router.refresh()
  }

  const handleSaveWebhook = async (webhookData: {
    url: string
    secret?: string
    events: ('response.created' | 'response.updated')[]
    enabled: boolean
  }) => {
    const newWebhook: Webhook = {
      id: editingWebhook?.id || crypto.randomUUID(),
      url: webhookData.url,
      secret: webhookData.secret,
      events: webhookData.events,
      enabled: webhookData.enabled,
    }

    let updatedWebhooks: Webhook[]
    if (editingWebhook) {
      updatedWebhooks = webhooks.map(w => w.id === editingWebhook.id ? newWebhook : w)
    } else {
      updatedWebhooks = [...webhooks, newWebhook]
    }

    const response = await apiFetch(`/api/forms/${form.id}`, {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        settings: {
          ...form.settings,
          webhooks: updatedWebhooks,
        },
      }),
    })

    if (!response.ok) {
      throw new Error('Failed to save webhook')
    }

    router.refresh()
  }

  const handleDeleteWebhook = async (webhookId: string) => {
    if (!confirm('Are you sure you want to delete this webhook?')) return

    const updatedWebhooks = webhooks.filter(w => w.id !== webhookId)

    const response = await apiFetch(`/api/forms/${form.id}`, {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        settings: {
          ...form.settings,
          webhooks: updatedWebhooks,
        },
      }),
    })

    if (response.ok) {
      router.refresh()
    }
  }

  const handleToggleWebhook = async (webhookId: string, enabled: boolean) => {
    const updatedWebhooks = webhooks.map(w => 
      w.id === webhookId ? { ...w, enabled } : w
    )

    await apiFetch(`/api/forms/${form.id}`, {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        settings: {
          ...form.settings,
          webhooks: updatedWebhooks,
        },
      }),
    })

    router.refresh()
  }

  return (
    <div className="space-y-8">
      {/* Webhook Modal */}
      <WebhookModal
        open={webhookModalOpen}
        onOpenChange={setWebhookModalOpen}
        existingWebhook={editingWebhook ? {
          id: editingWebhook.id || '',
          url: editingWebhook.url,
          secret: editingWebhook.secret,
          events: editingWebhook.events || ['response.created'],
          enabled: editingWebhook.enabled,
        } : undefined}
        onSave={handleSaveWebhook}
      />

      {/* Integration Modal for Google Sheets, Notion, Slack, Discord */}
      {selectedIntegrationType && (
        <IntegrationModal
          open={integrationModalOpen}
          onOpenChange={setIntegrationModalOpen}
          integrationType={selectedIntegrationType}
          formId={form.id}
          existingIntegration={editingIntegration ? {
            id: editingIntegration.id,
            name: editingIntegration.name,
            config: editingIntegration.config,
            enabled: editingIntegration.enabled,
          } : undefined}
          onSave={handleSaveIntegration}
        />
      )}

      {/* My Connections */}
      <section>
        <h2 className="text-[15px] font-semibold mb-1">My connections</h2>
        <p className="text-[13px] text-muted/60 mb-5">
          Integrations connected to this form. Enable, disable, or manage them here.
        </p>
        
        {connectedIntegrations.length > 0 ? (
          <div className="border border-border/40 rounded-2xl bg-white dark:bg-surface overflow-hidden">
            {connectedIntegrations.map((integration, idx) => (
              <div key={integration.id} className={cn(
                "flex items-center justify-between px-4 py-3",
                idx < connectedIntegrations.length - 1 && "border-b border-border/30"
              )}>
                <div className="flex items-center gap-3 min-w-0">
                  <div className="shrink-0">{integration.icon}</div>
                  <div className="min-w-0">
                    <div className="flex items-center gap-2">
                      <h3 className="text-[13px] font-medium truncate">{integration.name}</h3>
                      {integration.warning && (
                        <span className="w-1.5 h-1.5 rounded-full bg-orange-500 shrink-0" />
                      )}
                    </div>
                    {integration.type === 'webhook' && integration.data && (
                      <p className="text-[11px] text-muted/60 mt-0.5 font-mono truncate max-w-80">
                        {(integration.data as Webhook).url}
                      </p>
                    )}
                    {integration.type !== 'webhook' && integration.data && (
                      <p className="text-[11px] text-muted/60 mt-0.5">
                        {integration.enabled ? 'Active' : 'Paused'}
                      </p>
                    )}
                    {integration.warning && (
                      <p className="text-[11px] text-red-500 mt-0.5">{integration.warning}</p>
                    )}
                  </div>
                </div>
                <div className="flex items-center gap-1.5 shrink-0">
                  <Switch 
                    checked={integration.enabled} 
                    onCheckedChange={(enabled) => {
                      if (integration.type === 'webhook') {
                        handleToggleWebhook(integration.id, enabled)
                      } else {
                        handleToggleIntegration(integration.id, enabled)
                      }
                    }} 
                  />
                  <Button variant="ghost" size="icon" className="h-7 w-7 text-muted/60 hover:text-foreground">
                    <IconArrowRotateCounterClockwise className="h-3.5 w-3.5" />
                  </Button>
                  <Button 
                    variant="ghost" 
                    size="icon" 
                    className="h-7 w-7 text-muted/60 hover:text-foreground"
                    onClick={() => {
                      if (integration.type === 'webhook' && integration.data) {
                        handleEditWebhook(integration.data as Webhook)
                      } else if (integration.data) {
                        handleEditIntegration(integration.data as Integration)
                      }
                    }}
                  >
                    <IconPencil className="h-3.5 w-3.5" />
                  </Button>
                  <Button 
                    variant="ghost" 
                    size="icon" 
                    className="h-7 w-7 text-muted/60 hover:text-red-500"
                    onClick={() => {
                      if (integration.type === 'webhook') {
                        handleDeleteWebhook(integration.id)
                      } else {
                        handleDeleteIntegration(integration.id)
                      }
                    }}
                  >
                    <IconTrashCan className="h-3.5 w-3.5" />
                  </Button>
                </div>
              </div>
            ))}
          </div>
        ) : (
          <div className="border border-dashed border-border/40 rounded-2xl py-24 text-center">
            <div className="w-12 h-12 rounded-2xl bg-default/50 flex items-center justify-center mx-auto mb-4">
              <LinkIcon className="w-5 h-5 text-muted/40" />
            </div>
            <p className="font-semibold text-[15px] tracking-tight mb-1">No integrations connected yet</p>
            <p className="text-muted/60 text-[13px]">Connect an integration below to get started</p>
          </div>
        )}
      </section>

      {/* Discover Integrations */}
      <section>
        <h2 className="text-[15px] font-semibold mb-1">Discover integrations</h2>
        <p className="text-[13px] text-muted/60 mb-5">
          Make Zevform even more powerful with these tools.
        </p>

        <div className="border border-border/40 rounded-2xl bg-white dark:bg-surface overflow-hidden divide-y divide-border/30">
          {availableIntegrations.map((integration) => (
            <IntegrationCard 
              key={integration.id} 
              integration={integration} 
              onConnect={() => handleConnect(integration.id)}
            />
          ))}
        </div>
      </section>
    </div>
  )
}
