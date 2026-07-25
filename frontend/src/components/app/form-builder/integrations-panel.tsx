'use client'

import { useState } from 'react'
import { useFormBuilder } from '@/store/form-builder'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Switch } from '@/components/ui/switch'
import { Badge } from '@/components/ui/badge'
import { ScrollArea } from '@/components/ui/scroll-area'
import {
  Sheet,
  SheetContent,
  SheetHeader,
  SheetTitle,
} from '@/components/ui/sheet'
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogFooter,
} from '@/components/ui/dialog'
import { IconEmail1, IconChainLink2, IconTable, IconFileText, IconCreditCard1, IconPlusLarge, IconTrashCan, IconArrowRight, IconCheckmark1, IconLoader, IconSquareArrowOutTopLeft, IconArrowRotateCounterClockwise } from '@central-icons-react/round-outlined-radius-3-stroke-1.5'
import { toast } from '@heroui/react'
import { nanoid } from 'nanoid'
import { WebhookLogsDialog } from './webhook-logs-dialog'

interface Integration {
  id: string
  type: 'email' | 'webhook' | 'sheets' | 'notion' | 'stripe'
  name: string
  enabled: boolean
  config: Record<string, unknown>
}

interface IntegrationsPanelProps {
  open: boolean
  onClose: () => void
}

const integrationTypes = [
  {
    type: 'email' as const,
    name: 'Email',
    description: 'Send and receive emails for each submission.',
    icon: IconEmail1,
    color: 'bg-green-500',
    configurable: true,
  },
  {
    type: 'webhook' as const,
    name: 'Webhook',
    description: 'Receive a webhook for all submissions.',
    icon: IconChainLink2,
    color: 'bg-gray-700',
    configurable: true,
  },
  {
    type: 'sheets' as const,
    name: 'Google Sheets',
    description: 'Sync all your submissions to a Google Sheet stored on your Google Drive.',
    icon: IconTable,
    color: 'bg-green-600',
    configurable: true,
  },
  {
    type: 'notion' as const,
    name: 'Notion',
    description: 'Sync form responses directly to a Notion database.',
    icon: IconFileText,
    color: 'bg-gray-900',
    configurable: true,
  },
  {
    type: 'stripe' as const,
    name: 'Stripe',
    description: 'Collect payments from your form using Stripe.',
    icon: IconCreditCard1,
    color: 'bg-purple-600',
    isPro: true,
    configurable: true,
  },
]

export function IntegrationsPanel({ open, onClose }: IntegrationsPanelProps) {
  const { form, updateSettings } = useFormBuilder()
  const [configDialog, setConfigDialog] = useState<{
    open: boolean
    type: Integration['type'] | null
    integration: Integration | null
  }>({ open: false, type: null, integration: null })
  const [isSaving, setIsSaving] = useState(false)
  const [webhookLogsOpen, setWebhookLogsOpen] = useState(false)

  const integrations: Integration[] = form.settings.integrations || []

  const updateIntegrations = (newIntegrations: Integration[]) => {
    updateSettings({
      ...form.settings,
      integrations: newIntegrations,
    })
  }

  const getIntegrationsByType = (type: Integration['type']) => {
    return integrations.filter((i) => i.type === type)
  }

  const hasIntegration = (type: Integration['type']) => {
    return integrations.some((i) => i.type === type && i.enabled)
  }

  const openConfig = (type: Integration['type'], integration?: Integration) => {
    setConfigDialog({
      open: true,
      type,
      integration: integration || null,
    })
  }

  const closeConfig = () => {
    setConfigDialog({ open: false, type: null, integration: null })
  }

  const saveIntegration = async (integration: Integration) => {
    setIsSaving(true)
    
    try {
      const existingIndex = integrations.findIndex((i) => i.id === integration.id)
      
      if (existingIndex >= 0) {
        const updated = [...integrations]
        updated[existingIndex] = integration
        updateIntegrations(updated)
      } else {
        updateIntegrations([...integrations, integration])
      }
      
      toast.success(`${integration.name} integration saved`)
      closeConfig()
    } catch {
      toast.danger('Failed to save integration')
    } finally {
      setIsSaving(false)
    }
  }

  const removeIntegration = (id: string) => {
    updateIntegrations(integrations.filter((i) => i.id !== id))
    toast.success('Integration removed')
  }

  const toggleIntegration = (id: string, enabled: boolean) => {
    const updated = integrations.map((i) =>
      i.id === id ? { ...i, enabled } : i
    )
    updateIntegrations(updated)
  }

  return (
    <>
      <Sheet open={open} onOpenChange={(o) => !o && onClose()}>
        <SheetContent className="w-full sm:max-w-xl p-0">
          <SheetHeader className="px-6 py-4 border-b border-border/40">
            <SheetTitle className="text-[14px]">Integrate form to your favorite tools</SheetTitle>
          </SheetHeader>

          <ScrollArea className="h-[calc(100vh-80px)]">
            <div className="p-6">
              <div className="rounded-lg border border-border/40 divide-y divide-border/40">
                {integrationTypes.map((integrationType) => {
                  const Icon = integrationType.icon
                  const existingIntegrations = getIntegrationsByType(integrationType.type)
                  const isConnected = hasIntegration(integrationType.type)

                  return (
                    <div key={integrationType.type} className="p-4">
                      <div className="flex items-center gap-4">
                        {/* Icon */}
                        <div
                          className={`h-12 w-12 rounded-xl flex items-center justify-center ${integrationType.color}`}
                        >
                          <Icon className="h-6 w-6 text-white" />
                        </div>

                        {/* Info */}
                        <div className="flex-1 min-w-0">
                          <div className="flex items-center gap-2">
                            <h3 className="font-semibold text-foreground">
                              {integrationType.name}
                            </h3>
                            {integrationType.isPro && (
                              <Badge className="bg-accent text-accent-foreground text-[10px] px-1.5 py-0">
                                PRO
                              </Badge>
                            )}
                          </div>
                          <p className="text-sm text-muted mt-0.5">
                            {integrationType.description}
                          </p>
                        </div>

                        {/* Action */}
                        <div className="flex items-center gap-2">
                          {integrationType.type === 'email' ? (
                            <Button
                              variant="ghost"
                              size="sm"
                              className="text-muted"
                              onClick={() => openConfig(integrationType.type)}
                            >
                              Configure from settings
                              <IconArrowRight className="h-4 w-4 ml-1" />
                            </Button>
                          ) : isConnected ? (
                            <Button
                              variant="outline"
                              size="sm"
                              className="gap-2"
                              onClick={() => openConfig(integrationType.type, existingIntegrations[0])}
                            >
                              <IconCheckmark1 className="h-4 w-4 text-green-500" />
                              Connected
                            </Button>
                          ) : (
                            <Button
                              size="sm"
                              onClick={() => openConfig(integrationType.type)}
                            >
                              Connect
                            </Button>
                          )}
                        </div>
                      </div>

                      {/* Show existing integrations */}
                      {existingIntegrations.length > 0 && integrationType.type !== 'email' && (
                        <div className="mt-3 pl-16 space-y-2">
                          {existingIntegrations.map((integration) => (
                            <div
                              key={integration.id}
                              className="flex items-center justify-between p-2 rounded-md bg-default/50"
                            >
                              <div className="flex items-center gap-2">
                                <Switch
                                  checked={integration.enabled}
                                  onCheckedChange={(checked) =>
                                    toggleIntegration(integration.id, checked)
                                  }
                                />
                                <span className="text-sm text-foreground">
                                  {integration.config.name as string || integration.name}
                                </span>
                              </div>
                              <div className="flex items-center gap-1">
                                <Button
                                  variant="ghost"
                                  size="icon"
                                  className="h-7 w-7"
                                  onClick={() => openConfig(integrationType.type, integration)}
                                >
                                  <IconSquareArrowOutTopLeft className="h-3.5 w-3.5" />
                                </Button>
                                <Button
                                  variant="ghost"
                                  size="icon"
                                  className="h-7 w-7 text-danger"
                                  onClick={() => removeIntegration(integration.id)}
                                >
                                  <IconTrashCan className="h-3.5 w-3.5" />
                                </Button>
                              </div>
                            </div>
                          ))}
                          <div className="flex items-center gap-2">
                            <Button
                              variant="ghost"
                              size="sm"
                              className="text-muted"
                              onClick={() => openConfig(integrationType.type)}
                            >
                              <IconPlusLarge className="h-4 w-4 mr-1" />
                              Add another
                            </Button>
                            {integrationType.type === 'webhook' && (
                              <Button
                                variant="ghost"
                                size="sm"
                                className="text-muted"
                                onClick={() => setWebhookLogsOpen(true)}
                              >
                                <IconArrowRotateCounterClockwise className="h-4 w-4 mr-1" />
                                View logs
                              </Button>
                            )}
                          </div>
                        </div>
                      )}
                    </div>
                  )
                })}
              </div>
            </div>
          </ScrollArea>
        </SheetContent>
      </Sheet>

      {/* Configuration Dialogs */}
      <IntegrationConfigDialog
        open={configDialog.open}
        type={configDialog.type}
        integration={configDialog.integration}
        onClose={closeConfig}
        onSave={saveIntegration}
        isSaving={isSaving}
      />

      {/* Webhook Logs Dialog */}
      <WebhookLogsDialog
        open={webhookLogsOpen}
        onClose={() => setWebhookLogsOpen(false)}
        formId={form.id}
      />
    </>
  )
}

interface ConfigDialogProps {
  open: boolean
  type: Integration['type'] | null
  integration: Integration | null
  onClose: () => void
  onSave: (integration: Integration) => void
  isSaving: boolean
}

function IntegrationConfigDialog({
  open,
  type,
  integration,
  onClose,
  onSave,
  isSaving,
}: ConfigDialogProps) {
  const [config, setConfig] = useState<Record<string, unknown>>(
    integration?.config || {}
  )

  // Reset config when dialog opens with new integration
  useState(() => {
    setConfig(integration?.config || {})
  })

  if (!type) return null

  const handleSave = () => {
    const name = integrationTypes.find((t) => t.type === type)?.name || type
    onSave({
      id: integration?.id || nanoid(),
      type,
      name,
      enabled: integration?.enabled ?? true,
      config,
    })
  }

  const renderConfig = () => {
    switch (type) {
      case 'email':
        return (
          <div className="space-y-4">
            <div className="space-y-2">
              <Label>Notification Email</Label>
              <Input
                type="email"
                placeholder="you@example.com"
                value={(config.email as string) || ''}
                onChange={(e) => setConfig({ ...config, email: e.target.value })}
              />
              <p className="text-xs text-muted">
                Receive email notifications for each form submission
              </p>
            </div>
            <div className="flex items-center justify-between">
              <div>
                <Label>Send confirmation email to respondent</Label>
                <p className="text-xs text-muted">
                  Automatically send a copy to respondents
                </p>
              </div>
              <Switch
                checked={(config.sendConfirmation as boolean) || false}
                onCheckedChange={(checked) =>
                  setConfig({ ...config, sendConfirmation: checked })
                }
              />
            </div>
          </div>
        )

      case 'webhook':
        return (
          <div className="space-y-4">
            <div className="space-y-2">
              <Label>Webhook URL</Label>
              <Input
                type="url"
                placeholder="https://example.com/webhook"
                value={(config.url as string) || ''}
                onChange={(e) => setConfig({ ...config, url: e.target.value })}
              />
            </div>
            <div className="space-y-2">
              <Label>Secret (optional)</Label>
              <Input
                type="password"
                placeholder="Webhook secret for signature verification"
                value={(config.secret as string) || ''}
                onChange={(e) => setConfig({ ...config, secret: e.target.value })}
              />
              <p className="text-xs text-muted">
                Used to sign webhook payloads with HMAC-SHA256
              </p>
            </div>
          </div>
        )

      case 'sheets':
        return (
          <div className="space-y-4">
            <div className="space-y-2">
              <Label>Spreadsheet ID</Label>
              <Input
                placeholder="Enter Google Spreadsheet ID"
                value={(config.spreadsheetId as string) || ''}
                onChange={(e) => setConfig({ ...config, spreadsheetId: e.target.value })}
              />
              <p className="text-xs text-muted">
                Find the ID in your spreadsheet URL: docs.google.com/spreadsheets/d/<strong>SPREADSHEET_ID</strong>/edit
              </p>
            </div>
            <div className="space-y-2">
              <Label>Sheet Name</Label>
              <Input
                placeholder="Sheet1"
                value={(config.sheetName as string) || ''}
                onChange={(e) => setConfig({ ...config, sheetName: e.target.value })}
              />
            </div>
            <div className="rounded-md bg-default p-3">
              <p className="text-sm text-muted">
                <strong>Note:</strong> You&apos;ll need to set up a Google service account and share 
                the spreadsheet with it. Check our documentation for setup instructions.
              </p>
            </div>
          </div>
        )

      case 'notion':
        return (
          <div className="space-y-4">
            <div className="space-y-2">
              <Label>Notion IconServer ID</Label>
              <Input
                placeholder="Enter Notion database ID"
                value={(config.databaseId as string) || ''}
                onChange={(e) => setConfig({ ...config, databaseId: e.target.value })}
              />
              <p className="text-xs text-muted">
                The ID from your Notion database URL
              </p>
            </div>
            <div className="space-y-2">
              <Label>Integration Token</Label>
              <Input
                type="password"
                placeholder="secret_..."
                value={(config.token as string) || ''}
                onChange={(e) => setConfig({ ...config, token: e.target.value })}
              />
              <p className="text-xs text-muted">
                Create an integration at notion.so/my-integrations
              </p>
            </div>
          </div>
        )

      case 'stripe':
        return (
          <div className="space-y-4">
            <div className="rounded-md bg-accent/10 p-3 mb-4">
              <p className="text-sm text-accent">
                <strong>PRO Feature:</strong> Stripe payments require a Pro subscription.
              </p>
            </div>
            <div className="space-y-2">
              <Label>Stripe Secret Key</Label>
              <Input
                type="password"
                placeholder="sk_live_..."
                value={(config.secretKey as string) || ''}
                onChange={(e) => setConfig({ ...config, secretKey: e.target.value })}
              />
            </div>
            <div className="space-y-2">
              <Label>Price ID</Label>
              <Input
                placeholder="price_..."
                value={(config.priceId as string) || ''}
                onChange={(e) => setConfig({ ...config, priceId: e.target.value })}
              />
              <p className="text-xs text-muted">
                The Stripe Price ID for the product to charge
              </p>
            </div>
            <div className="flex items-center justify-between">
              <div>
                <Label>Test Mode</Label>
                <p className="text-xs text-muted">
                  Use Stripe test environment
                </p>
              </div>
              <Switch
                checked={(config.testMode as boolean) ?? true}
                onCheckedChange={(checked) =>
                  setConfig({ ...config, testMode: checked })
                }
              />
            </div>
          </div>
        )

      default:
        return null
    }
  }

  const title = integrationTypes.find((t) => t.type === type)?.name || 'Integration'

  return (
    <Dialog open={open} onOpenChange={(o) => !o && onClose()}>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>Configure {title}</DialogTitle>
        </DialogHeader>
        <div className="py-4">{renderConfig()}</div>
        <DialogFooter>
          <Button variant="outline" onClick={onClose}>
            Cancel
          </Button>
          <Button onClick={handleSave} disabled={isSaving}>
            {isSaving && <IconLoader className="h-4 w-4 mr-2 animate-spin" />}
            Save
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  )
}
