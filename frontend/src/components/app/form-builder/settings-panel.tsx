'use client'

import { useState, useEffect, useCallback } from 'react'
import Image from 'next/image'
import { useRouter } from 'next/navigation'
import { useFormBuilder } from '@/store/form-builder'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Textarea } from '@/components/ui/textarea'
import { Switch } from '@/components/ui/switch'
import { Badge } from '@/components/ui/badge'
import { ScrollArea } from '@/components/ui/scroll-area'
import { Separator } from '@/components/ui/separator'
import { Tabs, TabsList, TabsTrigger } from '@/components/ui/tabs'
import {
  Sheet,
  SheetContent,
  SheetHeader,
  SheetTitle,
} from '@/components/ui/sheet'
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select'
import { IconPlusLarge, IconTrashCan, IconCircleInfo, IconFloppyDisk1, IconGlobe, IconClipboard, IconCircleCheck, IconSquareArrowOutTopLeft, IconLoader, IconImages1, IconSettingsGear1, IconChainLink1 as LinkIcon, IconLock, IconCrown } from '@central-icons-react/round-outlined-radius-3-stroke-1.5'
import { toast, Chip } from '@heroui/react'
import { cn } from '@/lib/utils'
import { useProFeature } from '@/components/app/pro-feature-gate'
import type { Domain, DomainUrl } from '@/types/database'
import { apiFetch } from '@/lib/api'

interface SettingsPanelProps {
  open: boolean
  onClose: () => void
}

type SettingsTab = 'general' | 'email' | 'access' | 'hidden' | 'link' | 'domain' | 'language'

const settingsTabs: { id: SettingsTab; label: string; sublabel?: string }[] = [
  { id: 'general', label: 'General' },
  { id: 'email', label: 'Email Settings' },
  { id: 'access', label: 'Access' },
  { id: 'hidden', label: 'Hidden Fields', sublabel: '& variables' },
  { id: 'link', label: 'Link Settings' },
  { id: 'domain', label: 'Custom Domain' },
  { id: 'language', label: 'Language' },
]

const languages = [
  { code: 'en', name: 'English', flag: '🇺🇸' },
  { code: 'es', name: 'Spanish', flag: '🇪🇸' },
  { code: 'fr', name: 'French', flag: '🇫🇷' },
  { code: 'de', name: 'German', flag: '🇩🇪' },
  { code: 'pt', name: 'Portuguese', flag: '🇧🇷' },
  { code: 'it', name: 'Italian', flag: '🇮🇹' },
  { code: 'nl', name: 'Dutch', flag: '🇳🇱' },
  { code: 'ja', name: 'Japanese', flag: '🇯🇵' },
  { code: 'zh', name: 'Chinese', flag: '🇨🇳' },
  { code: 'ko', name: 'Korean', flag: '🇰🇷' },
  { code: 'ar', name: 'Arabic', flag: '🇸🇦' },
  { code: 'hi', name: 'Hindi', flag: '🇮🇳' },
]

export function SettingsPanel({ open, onClose }: SettingsPanelProps) {
  const router = useRouter()
  const { form, updateSettings, isDirty } = useFormBuilder()
  const [activeTab, setActiveTab] = useState<SettingsTab>('general')
  const [emailTab, setEmailTab] = useState<'me' | 'responder'>('me')
  const [isUploadingSocialPreview, setIsUploadingSocialPreview] = useState(false)
  const [isUploadingFavicon, setIsUploadingFavicon] = useState(false)
  
  // Pro feature checks
  const { shouldDisable: noCustomDomains } = useProFeature('customDomains')
  const { shouldDisable: noCustomOgImage } = useProFeature('customOgImage')
  const { shouldDisable: noCustomFavicon } = useProFeature('customFavicon')
  const { shouldDisable: noRemoveBranding } = useProFeature('removeBranding')
  const { shouldDisable: noResponderEmail } = useProFeature('responderEmailNotifications')
  const { shouldDisable: noPartialSubmissions } = useProFeature('partialSubmissions')
  
  // Domain state
  const [verifiedDomains, setVerifiedDomains] = useState<Domain[]>([])
  const [formDomainUrls, setFormDomainUrls] = useState<DomainUrl[]>([])
  const [isLoadingDomains, setIsLoadingDomains] = useState(false)
  const [selectedDomain, setSelectedDomain] = useState('')
  const [domainSlug, setDomainSlug] = useState('')
  const [isSavingDomainUrl, setIsSavingDomainUrl] = useState(false)

  // Subdomain state
  const [subdomainInput, setSubdomainInput] = useState('')
  const [formSubdomain, setFormSubdomain] = useState<{ domainId: string; domain: string; urlId: string } | null>(null)
  const [isCreatingSubdomain, setIsCreatingSubdomain] = useState(false)
  const [isRemovingSubdomain, setIsRemovingSubdomain] = useState(false)

  const loadDomainData = useCallback(async () => {
    if (!form.workspace_id) {
      setVerifiedDomains([])
      setIsLoadingDomains(false)
      return
    }
    
    setIsLoadingDomains(true)
    try {
      // Load verified domains for THIS workspace
      const domainsRes = await apiFetch(`/api/workspaces/${form.workspace_id}/domains`)
      if (domainsRes.ok) {
        const domainsData = await domainsRes.json()
        const allDomains = (domainsData.domains || []) as (Domain & { status?: string })[]
        setVerifiedDomains(allDomains.filter((d) => d.verified || d.status === 'verified'))

        // Check if this form has a subdomain mapped
        let foundSubdomain: typeof formSubdomain = null
        const urlsToSet: DomainUrl[] = []
        for (const domain of allDomains) {
          const urlsRes = await apiFetch(`/api/workspaces/${form.workspace_id}/domains/${domain.id}/urls`)
          if (urlsRes.ok) {
            const urlsData = await urlsRes.json()
            const domainUrls = ((urlsData.urls || []) as DomainUrl[]).filter((u: DomainUrl) => u.form_id === form.id)
            urlsToSet.push(...domainUrls)
            // Detect subdomain mapping for this form
            if (domain.domain.endsWith('.zevform.com') && domainUrls.length > 0) {
              foundSubdomain = { domainId: domain.id, domain: domain.domain, urlId: domainUrls[0].id }
            }
          }
        }
        setFormDomainUrls(urlsToSet)
        setFormSubdomain(foundSubdomain)
      }
    } catch (error) {
      console.error('Failed to load domain data:', error)
    } finally {
      setIsLoadingDomains(false)
    }
  }, [form.id, form.workspace_id])

  // Load verified domains and form's domain URLs
  useEffect(() => {
    if (open && activeTab === 'domain') {
      loadDomainData()
    }
  }, [open, activeTab, loadDomainData])

  const handleSaveDomainUrl = async () => {
    if (!selectedDomain || !domainSlug) {
      toast.danger('Please select a domain and enter a slug')
      return
    }

    const slugPattern = /^[a-z0-9-]+$/
    if (!slugPattern.test(domainSlug)) {
      toast.danger('Slug can only contain lowercase letters, numbers, and hyphens')
      return
    }

    setIsSavingDomainUrl(true)
    try {
      const res = await apiFetch(`/api/workspaces/${form.workspace_id}/domains/${selectedDomain}/urls`, {
        method: 'POST',
        body: JSON.stringify({
          form_id: form.id,
          slug: domainSlug,
          is_default: false,
        }),
      })

      if (!res.ok) {
        const err = await res.json().catch(() => null)
        if (err?.error?.includes('already') || err?.error?.includes('duplicate')) {
          toast.danger('This slug is already in use on this domain')
        } else {
          throw new Error(err?.error || 'Failed to save domain URL')
        }
        return
      }

      toast.success('Domain URL created')
      setSelectedDomain('')
      setDomainSlug('')
      await loadDomainData()
    } catch (error) {
      console.error(error)
      toast.danger('Failed to save domain URL')
    } finally {
      setIsSavingDomainUrl(false)
    }
  }

  const handleDeleteDomainUrl = async (urlId: string) => {
    // Find the domain_id for this URL
    const url = formDomainUrls.find(u => u.id === urlId)
    if (!url) return
    try {
      const res = await apiFetch(`/api/workspaces/${form.workspace_id}/domains/${url.domain_id}/urls/${urlId}`, {
        method: 'DELETE',
      })
      if (!res.ok) throw new Error('Failed to delete URL')
      setFormDomainUrls(formDomainUrls.filter(u => u.id !== urlId))
      toast.success('URL deleted')
    } catch {
      toast.danger('Failed to delete URL')
    }
  }

  const getDomainName = (domainId: string) => {
    const domain = verifiedDomains.find(d => d.id === domainId)
    return domain?.domain || 'Unknown'
  }

  const handleSetupSubdomain = async () => {
    const name = subdomainInput.trim().toLowerCase()
    if (!name || !form.workspace_id) return

    if (!/^[a-z0-9]([a-z0-9-]*[a-z0-9])?$/.test(name)) {
      toast.danger('Subdomain can only contain lowercase letters, numbers, and hyphens')
      return
    }

    setIsCreatingSubdomain(true)
    try {
      const fullDomain = `${name}.zevform.com`

      // Step 1: Create the subdomain at workspace level
      const domainRes = await apiFetch(`/api/workspaces/${form.workspace_id}/domains`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ domain: fullDomain }),
      })

      if (!domainRes.ok) {
        const err = await domainRes.json().catch(() => null)
        toast.danger(err?.error || 'Failed to create subdomain')
        return
      }

      const domainData = await domainRes.json()
      const newDomain = domainData.domain || domainData

      // Step 2: Map the root of this subdomain to this form
      const urlRes = await apiFetch(`/api/workspaces/${form.workspace_id}/domains/${newDomain.id}/urls`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          form_id: form.id,
          slug: '',
          is_default: true,
        }),
      })

      if (!urlRes.ok) {
        toast.danger('Subdomain created but failed to link to this form')
        return
      }

      const urlData = await urlRes.json()
      setFormSubdomain({ domainId: newDomain.id, domain: fullDomain, urlId: urlData.id })
      setSubdomainInput('')
      toast.success(`${fullDomain} is now active!`)
      await loadDomainData()
    } catch {
      toast.danger('Failed to setup subdomain')
    } finally {
      setIsCreatingSubdomain(false)
    }
  }

  const handleRemoveSubdomain = async () => {
    if (!formSubdomain || !form.workspace_id) return

    setIsRemovingSubdomain(true)
    try {
      // Delete the domain URL mapping
      await apiFetch(`/api/workspaces/${form.workspace_id}/domains/${formSubdomain.domainId}/urls/${formSubdomain.urlId}`, {
        method: 'DELETE',
      })
      setFormSubdomain(null)
      toast.success('Subdomain removed from this form')
      await loadDomainData()
    } catch {
      toast.danger('Failed to remove subdomain')
    } finally {
      setIsRemovingSubdomain(false)
    }
  }

  // Local state for settings
  const settings = form.settings
  
  // Hidden fields state
  const [hiddenFields, setHiddenFields] = useState<string[]>(
    settings.hiddenFields || []
  )
  const [newHiddenField, setNewHiddenField] = useState('')
  
  // Variables state
  const [variables, setVariables] = useState<{ name: string; type: string }[]>(
    settings.variables || []
  )
  const [newVarName, setNewVarName] = useState('')
  const [newVarType, setNewVarType] = useState('')

  const handleUpdateSetting = (key: string, value: unknown) => {
    updateSettings({
      ...settings,
      [key]: value,
    })
  }

  const handleSaveHiddenFields = () => {
    updateSettings({
      ...settings,
      hiddenFields,
      variables,
    })
    toast.success('Hidden fields saved')
  }

  const addHiddenField = () => {
    if (newHiddenField && !hiddenFields.includes(newHiddenField)) {
      setHiddenFields([...hiddenFields, newHiddenField])
      setNewHiddenField('')
    }
  }

  const removeHiddenField = (field: string) => {
    setHiddenFields(hiddenFields.filter((f) => f !== field))
  }

  const addVariable = () => {
    if (newVarName && newVarType) {
      setVariables([...variables, { name: newVarName, type: newVarType }])
      setNewVarName('')
      setNewVarType('')
    }
  }

  const removeVariable = (name: string) => {
    setVariables(variables.filter((v) => v.name !== name))
  }

  const renderContent = () => {
    switch (activeTab) {
      case 'general':
        return (
          <div className="space-y-1">
            <h2 className="text-lg font-semibold mb-6">Display</h2>
            
            {/* Progress Bar */}
            <div className="flex items-center justify-between py-4 border-b">
              <div>
                <p className="font-medium">Progress Bar</p>
              </div>
              <Switch
                checked={settings.showProgressBar}
                onCheckedChange={(checked) => handleUpdateSetting('showProgressBar', checked)}
              />
            </div>

            {/* Navigation Arrows */}
            <div className="flex items-center justify-between py-4 border-b">
              <div>
                <p className="font-medium">Navigation Arrows</p>
                <p className="text-sm text-muted mt-1">
                  These are the &quot;Up&quot; and &quot;Down&quot; arrows that are shown in bottom right corner
                  of the form (except mobiles). This helps users in navigating the form.
                </p>
              </div>
              <Switch
                checked={settings.showNavigationArrows ?? true}
                onCheckedChange={(checked) => handleUpdateSetting('showNavigationArrows', checked)}
              />
            </div>

            {/* Refill Link */}
            <div className={cn("flex items-center justify-between py-4 border-b", noPartialSubmissions && "opacity-60")}>
              <div>
                <div className="flex items-center gap-2">
                  <p className="font-medium">Refill Link</p>
                  <Chip
                    size="sm"
                    className={cn("cursor-pointer", noPartialSubmissions ? "bg-accent-soft text-accent-soft-foreground" : "bg-accent text-accent-foreground")}
                    onClick={noPartialSubmissions ? () => router.push('/billing') : undefined}
                    >
                      {noPartialSubmissions && <IconLock className="w-3 h-3 mr-1" />}
                      PRO
                    </Chip>
                </div>
                <p className="text-sm text-muted mt-1">
                  When enabled, all form submissions will have a refill link generated by default,
                  allowing respondents to easily resubmit the form with their previous answers pre-filled.
                </p>
              </div>
              <Switch
                checked={settings.enableRefillLink ?? false}
                onCheckedChange={(checked) => handleUpdateSetting('enableRefillLink', checked)}
                disabled={noPartialSubmissions}
              />
            </div>

            {/* reCaptcha */}
            <div className="flex items-center justify-between py-4 border-b">
              <div>
                <p className="font-medium">Enable reCaptcha</p>
                <p className="text-sm text-muted mt-1">
                  Please disable it if you are using custom domain otherwise your form won&apos;t work.
                  We will soon allow you to add your own reCaptcha key for custom domains.
                </p>
              </div>
              <Switch
                checked={settings.enableRecaptcha ?? false}
                onCheckedChange={(checked) => handleUpdateSetting('enableRecaptcha', checked)}
              />
            </div>

            {/* Show Powered By */}
            <div className={cn("flex items-center justify-between py-4", noRemoveBranding && "opacity-60")}>
              <div>
                <div className="flex items-center gap-2">
                  <p className="font-medium">Show &quot;Powered By Zevform&quot;</p>
                  <Chip
                    size="sm"
                    className={cn("cursor-pointer", noRemoveBranding ? "bg-accent-soft text-accent-soft-foreground" : "bg-accent text-accent-foreground")}
                    onClick={noRemoveBranding ? () => router.push('/billing') : undefined}
                    >
                      {noRemoveBranding && <IconLock className="w-3 h-3 mr-1" />}
                      PRO
                    </Chip>
                </div>
                <p className="text-sm text-muted mt-1">
                  Upgrade to Pro to remove Zevform branding from your forms.
                </p>
              </div>
              <Switch
                checked={settings.showPoweredBy ?? true}
                onCheckedChange={(checked) => handleUpdateSetting('showPoweredBy', checked)}
                disabled={noRemoveBranding}
              />
            </div>

            {/* Custom CSS */}
            <div className="space-y-3 py-4 border-t">
              <div>
                <p className="font-medium">Custom CSS</p>
                <p className="text-sm text-muted mt-1">
                  Add custom CSS to style your form beyond the built-in theme options.
                </p>
              </div>
              <Textarea
                placeholder={`/* Add your custom CSS here */\n.form-container {\n  /* Your styles */\n}`}
                value={settings.customCSS || ''}
                onChange={(e) => handleUpdateSetting('customCSS', e.target.value)}
                className="font-mono text-sm min-h-37.5"
              />
            </div>
          </div>
        )

      case 'email':
        return (
          <div className="space-y-6">
            {/* Email Tab Toggle */}
            <Tabs value={emailTab} onValueChange={(v) => setEmailTab(v as 'me' | 'responder')}>
              <TabsList className="w-full">
                <TabsTrigger value="me" className="flex-1">Email to Me</TabsTrigger>
                <TabsTrigger value="responder" className="flex-1">Email to Responder</TabsTrigger>
              </TabsList>
            </Tabs>

            {emailTab === 'me' ? (
              <div className="space-y-6">
                {/* Receive Email Notifications */}
                <div className="flex items-center justify-between py-4 border-b">
                  <div>
                    <p className="font-medium">Receive Email Notifications</p>
                    <p className="text-sm text-muted mt-1">
                      Receive email notifications when someone submits your form.
                    </p>
                  </div>
                  <Switch
                    checked={settings.emailNotifications?.enabled ?? false}
                    onCheckedChange={(checked) =>
                      handleUpdateSetting('emailNotifications', {
                        ...settings.emailNotifications,
                        enabled: checked,
                      })
                    }
                  />
                </div>

                {/* To Email */}
                <div className="space-y-2">
                  <Label>To</Label>
                  <div className="relative">
                    <Input
                      placeholder="your@email.com"
                      value={settings.emailNotifications?.to || ''}
                      onChange={(e) =>
                        handleUpdateSetting('emailNotifications', {
                          ...settings.emailNotifications,
                          to: e.target.value,
                        })
                      }
                      className="pr-20"
                    />
                    {settings.emailNotifications?.to && (
                      <div className="absolute right-3 top-1/2 -translate-y-1/2 flex items-center gap-1.5 text-xs text-green-600">
                        <IconCircleCheck className="w-3.5 h-3.5" />
                        <span>Saved</span>
                      </div>
                    )}
                  </div>
                  <p className="text-xs text-muted">
                    Receiver&apos;s email address for notifications. Changes auto-save.
                  </p>
                </div>

                {/* Reply To */}
                <div className="space-y-2">
                  <div className="flex items-center justify-between">
                    <Label>Reply To</Label>
                    {settings.emailNotifications?.replyTo && (
                      <span className="flex items-center gap-1 text-xs text-green-600">
                        <IconCircleCheck className="w-3.5 h-3.5" />
                        Saved
                      </span>
                    )}
                  </div>
                  <Select
                    value={settings.emailNotifications?.replyTo || ''}
                    onValueChange={(value) =>
                      handleUpdateSetting('emailNotifications', {
                        ...settings.emailNotifications,
                        replyTo: value,
                      })
                    }
                  >
                    <SelectTrigger>
                      <SelectValue placeholder="-- Select an email block from the form --" />
                    </SelectTrigger>
                    <SelectContent>
                      {form.questions
                        .filter((q) => q.type === 'email')
                        .map((q) => (
                          <SelectItem key={q.id} value={q.id}>
                            {q.title}
                          </SelectItem>
                        ))}
                    </SelectContent>
                  </Select>
                  <p className="text-xs text-muted">
                    Choose an email block from your form and the answer of that field will be set
                    as Reply To of the notification email.
                  </p>
                </div>

                {/* Email Subject */}
                <div className="space-y-2">
                  <div className="flex items-center justify-between">
                    <Label>Email Subject</Label>
                    {settings.emailNotifications?.subject && (
                      <span className="flex items-center gap-1 text-xs text-green-600">
                        <IconCircleCheck className="w-3.5 h-3.5" />
                        Saved
                      </span>
                    )}
                  </div>
                  <p className="text-xs text-muted">
                    Customize the subject of the notification email. Use @ to include questions and variables.
                  </p>
                  <Input
                    placeholder={`🎉 You received a new submission in ${form.title}`}
                    value={settings.emailNotifications?.subject || ''}
                    onChange={(e) =>
                      handleUpdateSetting('emailNotifications', {
                        ...settings.emailNotifications,
                        subject: e.target.value,
                      })
                    }
                  />
                </div>

                {/* Email Body */}
                <div className="space-y-2">
                  <div className="flex items-center justify-between">
                    <Label>Email Body</Label>
                    {settings.emailNotifications?.body && (
                      <span className="flex items-center gap-1 text-xs text-green-600">
                        <IconCircleCheck className="w-3.5 h-3.5" />
                        Saved
                      </span>
                    )}
                  </div>
                  <p className="text-xs text-muted">
                    Customize the body of the notification email. Use @Form Name and @All Answers as placeholders.
                  </p>
                  <Textarea
                    rows={6}
                    placeholder="Hi,

Your form @Form Name just received a new submission.

Here are the details:
@All Answers

Thanks,
Zevform"
                    value={settings.emailNotifications?.body || ''}
                    onChange={(e) =>
                      handleUpdateSetting('emailNotifications', {
                        ...settings.emailNotifications,
                        body: e.target.value,
                      })
                    }
                  />
                </div>
              </div>
            ) : (
              <div className="space-y-6">
                {/* Gate responder email for free users */}
                {noResponderEmail ? (
                  <div className="rounded-lg border border-dashed border-accent/30 bg-accent/5 p-8 text-center">
                    <div className="w-16 h-16 rounded-full bg-accent/10 flex items-center justify-center mx-auto mb-4">
                      <IconCrown className="w-8 h-8 text-accent" />
                    </div>
                    <h3 className="text-lg font-semibold mb-2">Respondent Emails</h3>
                    <p className="text-sm text-muted mb-6 max-w-sm mx-auto">
                      Send automatic confirmation emails to respondents after they submit your form. Upgrade to Pro to unlock.
                    </p>
                    <Button onClick={() => router.push('/billing')}>
                      Upgrade to Pro
                    </Button>
                  </div>
                ) : (
                  <>
                    {/* Send Confirmation to Responder */}
                    <div className="flex items-center justify-between py-4 border-b">
                      <div>
                        <p className="font-medium">Send Confirmation Email</p>
                        <p className="text-sm text-muted mt-1">
                          Send an automatic confirmation email to the respondent after submission.
                        </p>
                      </div>
                      <Switch
                        checked={settings.responderEmail?.enabled ?? false}
                        onCheckedChange={(checked) =>
                          handleUpdateSetting('responderEmail', {
                            ...settings.responderEmail,
                            enabled: checked,
                          })
                        }
                      />
                    </div>

                    {/* Responder Email Field */}
                    <div className="space-y-2">
                      <Label>Respondent Email Field</Label>
                      <Select
                        value={settings.responderEmail?.emailField || ''}
                        onValueChange={(value) =>
                          handleUpdateSetting('responderEmail', {
                            ...settings.responderEmail,
                            emailField: value,
                          })
                        }
                      >
                        <SelectTrigger>
                          <SelectValue placeholder="-- Select an email block from the form --" />
                        </SelectTrigger>
                        <SelectContent>
                          {form.questions
                            .filter((q) => q.type === 'email')
                            .map((q) => (
                              <SelectItem key={q.id} value={q.id}>
                                {q.title}
                              </SelectItem>
                            ))}
                        </SelectContent>
                      </Select>
                    </div>

                    {/* Confirmation Subject */}
                    <div className="space-y-2">
                      <Label>Confirmation Subject</Label>
                      <Input
                        placeholder="Thank you for your submission!"
                        value={settings.responderEmail?.subject || ''}
                        onChange={(e) =>
                          handleUpdateSetting('responderEmail', {
                            ...settings.responderEmail,
                            subject: e.target.value,
                          })
                        }
                      />
                    </div>

                    {/* Confirmation Body */}
                    <div className="space-y-2">
                      <Label>Confirmation Message</Label>
                      <Textarea
                        rows={6}
                        placeholder="Thank you for submitting the form. We have received your response and will get back to you soon."
                        value={settings.responderEmail?.body || ''}
                        onChange={(e) =>
                          handleUpdateSetting('responderEmail', {
                            ...settings.responderEmail,
                            body: e.target.value,
                          })
                        }
                      />
                    </div>
                  </>
                )}
              </div>
            )}
          </div>
        )

      case 'access':
        return (
          <div className="space-y-1">
            <h2 className="text-lg font-semibold mb-6">Access & Scheduling</h2>

            {/* Close Form */}
            <div className="flex items-center justify-between py-4 border-b">
              <p className="font-medium">Close Form</p>
              <Switch
                checked={settings.closeForm ?? false}
                onCheckedChange={(checked) => handleUpdateSetting('closeForm', checked)}
              />
            </div>

            {/* Close Form By Date */}
            <div className="flex items-center justify-between py-4 border-b">
              <div>
                <p className="font-medium">Close Form By Date</p>
                <p className="text-sm text-muted mt-1">
                  Automatically close the form after a specific date.
                </p>
              </div>
              <Switch
                checked={settings.closeByDate?.enabled ?? false}
                onCheckedChange={(checked) =>
                  handleUpdateSetting('closeByDate', {
                    ...settings.closeByDate,
                    enabled: checked,
                  })
                }
              />
            </div>

            {settings.closeByDate?.enabled && (
              <div className="py-4 border-b">
                <Input
                  type="datetime-local"
                  value={settings.closeByDate?.date || ''}
                  onChange={(e) =>
                    handleUpdateSetting('closeByDate', {
                      ...settings.closeByDate,
                      date: e.target.value,
                    })
                  }
                />
              </div>
            )}

            {/* Close Form By Submissions */}
            <div className="flex items-center justify-between py-4 border-b">
              <div>
                <p className="font-medium">Close Form By Submissions</p>
                <p className="text-sm text-muted mt-1">
                  Automatically close the form after reaching a specific number of submissions.
                </p>
              </div>
              <Switch
                checked={settings.closeBySubmissions?.enabled ?? false}
                onCheckedChange={(checked) =>
                  handleUpdateSetting('closeBySubmissions', {
                    ...settings.closeBySubmissions,
                    enabled: checked,
                  })
                }
              />
            </div>

            {settings.closeBySubmissions?.enabled && (
              <div className="py-4 border-b">
                <Input
                  type="number"
                  min={1}
                  placeholder="Maximum submissions"
                  value={settings.closeBySubmissions?.max || ''}
                  onChange={(e) =>
                    handleUpdateSetting('closeBySubmissions', {
                      ...settings.closeBySubmissions,
                      max: parseInt(e.target.value),
                    })
                  }
                />
              </div>
            )}

            {/* Auto-refresh on Inactivity */}
            <div className="flex items-center justify-between py-4">
              <div>
                <p className="font-medium">Auto-refresh on Inactivity</p>
                <p className="text-sm text-muted mt-1">
                  Automatically refresh the form after a period of inactivity.
                </p>
              </div>
              <Switch
                checked={settings.autoRefresh ?? false}
                onCheckedChange={(checked) => handleUpdateSetting('autoRefresh', checked)}
              />
            </div>
          </div>
        )

      case 'hidden':
        return (
          <div className="space-y-6">
            <div className="flex items-center justify-between">
              <div>
                <h2 className="text-lg font-semibold">Hidden Fields</h2>
                <p className="text-sm text-muted mt-1">
                  Use hidden fields to fill data using URL parameters. You can also use this for UTM parameters.
                </p>
              </div>
              <Button size="sm" onClick={handleSaveHiddenFields}>
                <IconFloppyDisk1 className="h-4 w-4 mr-2" />
                Save
              </Button>
            </div>

            <div className="space-y-3">
              <div className="flex gap-2">
                <Input
                  placeholder="Enter field name (e.g., utm_source)"
                  value={newHiddenField}
                  onChange={(e) => setNewHiddenField(e.target.value)}
                  onKeyDown={(e) => e.key === 'Enter' && addHiddenField()}
                />
                <Button onClick={addHiddenField}>
                  <IconPlusLarge className="h-4 w-4" />
                </Button>
              </div>
              <p className="text-xs text-muted">
                Select from the dropdown or enter your own.
              </p>

              {hiddenFields.length > 0 && (
                <div className="space-y-2 mt-4">
                  {hiddenFields.map((field) => (
                    <div
                      key={field}
                      className="flex items-center justify-between p-3 rounded-md border"
                    >
                      <code className="text-sm">{field}</code>
                      <Button
                        variant="ghost"
                        size="icon"
                        className="h-8 w-8"
                        onClick={() => removeHiddenField(field)}
                      >
                        <IconTrashCan className="h-4 w-4" />
                      </Button>
                    </div>
                  ))}
                </div>
              )}
            </div>

            <Separator />

            <div className="space-y-4">
              <div>
                <h2 className="text-lg font-semibold">Variables</h2>
                <p className="text-sm text-muted mt-1">
                  Use variables to do calculations in the form.
                </p>
              </div>

              <div className="flex gap-2">
                <Input
                  placeholder="New variable name"
                  value={newVarName}
                  onChange={(e) => setNewVarName(e.target.value)}
                  className="flex-1"
                />
                <Select value={newVarType} onValueChange={setNewVarType}>
                  <SelectTrigger className="w-40">
                    <SelectValue placeholder="-- Select type --" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="number">Number</SelectItem>
                    <SelectItem value="text">Text</SelectItem>
                    <SelectItem value="date">Date</SelectItem>
                  </SelectContent>
                </Select>
                <Button onClick={addVariable} disabled={!newVarName || !newVarType}>
                  Add
                </Button>
              </div>

              <p className="text-xs text-muted">
                Default variables <strong>score</strong> and <strong>price</strong> are already available.
                So you need not to add them.
              </p>

              {variables.length > 0 && (
                <div className="space-y-2 mt-4">
                  {variables.map((variable) => (
                    <div
                      key={variable.name}
                      className="flex items-center justify-between p-3 rounded-md border"
                    >
                      <div className="flex items-center gap-3">
                        <code className="text-sm">{variable.name}</code>
                        <Chip size="sm">{variable.type}</Chip>
                      </div>
                      <Button
                        variant="ghost"
                        size="icon"
                        className="h-8 w-8"
                        onClick={() => removeVariable(variable.name)}
                      >
                        <IconTrashCan className="h-4 w-4" />
                      </Button>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>
        )

      case 'link':
        return (
          <div className="space-y-6">
            <div className="flex items-center justify-between">
              <div>
                <h2 className="text-lg font-semibold">Link Settings</h2>
                <p className="text-sm text-muted mt-1">
                  Setup how your forms will appear in social media like Facebook, X etc.
                </p>
              </div>
              <Button size="sm">
                <IconFloppyDisk1 className="h-4 w-4 mr-2" />
                Save
              </Button>
            </div>

            {/* Title */}
            <div className="space-y-2">
              <Label>Title</Label>
              <Input
                value={settings.seo?.title || form.title}
                onChange={(e) =>
                  handleUpdateSetting('seo', {
                    ...settings.seo,
                    title: e.target.value,
                  })
                }
                maxLength={60}
              />
              <p className="text-xs text-muted">Max characters 60.</p>
            </div>

            {/* Description */}
            <div className="space-y-2">
              <Label>Description</Label>
              <Textarea
                value={settings.seo?.description || `Fill out my ${form.title}`}
                onChange={(e) =>
                  handleUpdateSetting('seo', {
                    ...settings.seo,
                    description: e.target.value,
                  })
                }
                maxLength={110}
                rows={3}
              />
              <p className="text-xs text-muted">Max characters 110.</p>
            </div>

            {/* Social Preview Image */}
            <div className={cn("space-y-2", noCustomOgImage && "opacity-60")}>
              <div className="flex items-center gap-2">
                <Label>Social Preview Image</Label>
                <Chip
                  size="sm"
                  className={cn("cursor-pointer", noCustomOgImage ? "bg-accent-soft text-accent-soft-foreground" : "bg-accent text-accent-foreground")}
                  onClick={noCustomOgImage ? () => router.push('/billing') : undefined}
                  >
                    {noCustomOgImage && <IconLock className="w-3 h-3 mr-1" />}
                    PRO
                  </Chip>
              </div>
              {noCustomOgImage ? (
                <div 
                  className="flex flex-col items-center justify-center w-full h-24 border-2 border-dashed border-accent/30 rounded-lg bg-accent/5 cursor-pointer"
                  onClick={() => router.push('/billing')}
                >
                  <IconCrown className="w-6 h-6 text-accent mb-1" />
                  <p className="text-xs text-accent font-medium">Upgrade to Pro</p>
                </div>
              ) : settings.seo?.image ? (
                <div className="space-y-2">
                  <div className="relative w-full h-32 rounded-lg border overflow-hidden">
                    <Image 
                      src={settings.seo.image} 
                      alt="Social preview" 
                      fill
                      className="object-cover"
                      sizes="400px"
                    />
                    <Button
                      variant="destructive"
                      size="icon"
                      className="absolute top-2 right-2 h-6 w-6"
                      onClick={() => handleUpdateSetting('seo', { ...settings.seo, image: undefined })}
                    >
                      <IconTrashCan className="h-3 w-3" />
                    </Button>
                  </div>
                </div>
              ) : (
                <label className={cn(
                  "flex flex-col items-center justify-center w-full h-24 border-2 border-dashed border-border rounded-lg transition-colors",
                  isUploadingSocialPreview ? "opacity-50 cursor-wait" : "cursor-pointer hover:border-foreground/30"
                )}>
                  {isUploadingSocialPreview ? (
                    <>
                      <IconLoader className="w-6 h-6 text-muted mb-1 animate-spin" />
                      <p className="text-xs text-muted">Uploading...</p>
                    </>
                  ) : (
                    <>
                      <IconImages1 className="w-6 h-6 text-muted mb-1" />
                      <p className="text-xs text-muted">Click to upload</p>
                      <p className="text-[10px] text-muted">1200x630, up to 5MB</p>
                    </>
                  )}
                  <input 
                    type="file" 
                    className="hidden" 
                    accept="image/*"
                    disabled={isUploadingSocialPreview}
                    onChange={async (e) => {
                      const file = e.target.files?.[0]
                      if (!file) return
                      
                      if (file.size > 5 * 1024 * 1024) {
                        toast.danger('Image must be less than 5MB')
                        return
                      }
                      
                      setIsUploadingSocialPreview(true)
                      try {
                        const formData = new FormData()
                        formData.append('file', file)
                        formData.append('category', 'social-preview')
                        formData.append('formId', form.id)
                        
                        const response = await apiFetch('/api/upload', {
                          method: 'POST',
                          body: formData,
                        })
                        
                        if (!response.ok) {
                          const error = await response.json()
                          throw new Error(error.error || 'Upload failed')
                        }
                        
                        const data = await response.json()
                        handleUpdateSetting('seo', { ...settings.seo, image: data.url })
                        toast.success('Social preview image uploaded')
                      } catch (error) {
                        console.error('Upload error:', error)
                        toast.danger(error instanceof Error ? error.message : 'Failed to upload image')
                      } finally {
                        setIsUploadingSocialPreview(false)
                      }
                    }}
                  />
                </label>
              )}
              <p className="text-xs text-muted">
                Recommended size 1200x630. Should be less than 5MB.
              </p>
            </div>

            {/* Favicon */}
            <div className={cn("space-y-2", noCustomFavicon && "opacity-60")}>
              <div className="flex items-center gap-2">
                <Label>Favicon</Label>
                <Chip
                  size="sm"
                  className={cn("cursor-pointer", noCustomFavicon ? "bg-accent-soft text-accent-soft-foreground" : "bg-accent text-accent-foreground")}
                  onClick={noCustomFavicon ? () => router.push('/billing') : undefined}
                  >
                    {noCustomFavicon && <IconLock className="w-3 h-3 mr-1" />}
                    PRO
                  </Chip>
              </div>
              {noCustomFavicon ? (
                <div 
                  className="flex items-center gap-3 w-full p-3 border-2 border-dashed border-accent/30 rounded-lg bg-accent/5 cursor-pointer"
                  onClick={() => router.push('/billing')}
                >
                  <IconCrown className="w-5 h-5 text-accent" />
                  <span className="text-sm text-accent font-medium">Upgrade to Pro to add custom favicon</span>
                </div>
              ) : settings.seo?.favicon ? (
                <div className="flex items-center gap-3 p-3 border rounded-lg">
                  <div className="relative w-8 h-8">
                    <Image 
                      src={settings.seo.favicon} 
                      alt="Favicon" 
                      fill
                      className="object-contain"
                      sizes="32px"
                    />
                  </div>
                  <span className="text-sm text-muted flex-1 truncate">
                    {settings.seo.favicon.split('/').pop()}
                  </span>
                  <Button
                    variant="ghost"
                    size="icon"
                    className="h-7 w-7 text-danger"
                    onClick={() => handleUpdateSetting('seo', { ...settings.seo, favicon: undefined })}
                  >
                    <IconTrashCan className="h-3.5 w-3.5" />
                  </Button>
                </div>
              ) : (
                <label className={cn(
                  "flex items-center gap-3 w-full p-3 border-2 border-dashed border-border rounded-lg transition-colors",
                  isUploadingFavicon ? "opacity-50 cursor-wait" : "cursor-pointer hover:border-foreground/30"
                )}>
                  {isUploadingFavicon ? (
                    <>
                      <IconLoader className="w-5 h-5 text-muted animate-spin" />
                      <span className="text-sm text-muted">Uploading...</span>
                    </>
                  ) : (
                    <>
                      <IconImages1 className="w-5 h-5 text-muted" />
                      <span className="text-sm text-muted">Click to upload favicon</span>
                    </>
                  )}
                  <input 
                    type="file" 
                    className="hidden" 
                    accept=".ico,.png,.jpg,.jpeg,.svg,image/*"
                    disabled={isUploadingFavicon}
                    onChange={async (e) => {
                      const file = e.target.files?.[0]
                      if (!file) return
                      
                      if (file.size > 1 * 1024 * 1024) {
                        toast.danger('Favicon must be less than 1MB')
                        return
                      }
                      
                      setIsUploadingFavicon(true)
                      try {
                        const formData = new FormData()
                        formData.append('file', file)
                        formData.append('category', 'favicon')
                        formData.append('formId', form.id)
                        
                        const response = await apiFetch('/api/upload', {
                          method: 'POST',
                          body: formData,
                        })
                        
                        if (!response.ok) {
                          const error = await response.json()
                          throw new Error(error.error || 'Upload failed')
                        }
                        
                        const data = await response.json()
                        handleUpdateSetting('seo', { ...settings.seo, favicon: data.url })
                        toast.success('Favicon uploaded')
                      } catch (error) {
                        console.error('Upload error:', error)
                        toast.danger(error instanceof Error ? error.message : 'Failed to upload favicon')
                      } finally {
                        setIsUploadingFavicon(false)
                      }
                    }}
                  />
                </label>
              )}
              <p className="text-xs text-muted">
                Recommended size 60x60. Ideally .ico or .png image.
              </p>
            </div>

            <Separator />

            <p className="text-sm text-muted text-center">
              Want to use your own domain? Check the <span className="text-accent">Custom Domain</span> tab.
            </p>
          </div>
        )

      case 'domain':
        // Subdomain section (available to all users)
        const subdomainSection = (
          <div className="space-y-4">
            <div>
              <h2 className="text-lg font-semibold">Subdomain</h2>
              <p className="text-sm text-muted mt-1">
                Give this form its own subdomain on zevform.com — no DNS setup needed.
              </p>
            </div>

            {formSubdomain ? (
              <div className="rounded-lg border p-4 space-y-3">
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-2">
                    <IconGlobe className="h-5 w-5 text-emerald-500" />
                    <span className="font-medium">{formSubdomain.domain}</span>
                  </div>
                  <Chip size="sm" color="success">
                    <IconCircleCheck className="h-3 w-3 mr-1" />
                    Active
                  </Chip>
                </div>
                <div className="flex items-center gap-2 bg-default/50 rounded-md px-3 py-2">
                  <code className="text-sm flex-1">https://{formSubdomain.domain}</code>
                  <Button
                    variant="ghost"
                    size="icon"
                    className="h-7 w-7"
                    onClick={() => {
                      navigator.clipboard.writeText(`https://${formSubdomain.domain}`)
                      toast.success('URL copied to clipboard')
                    }}
                  >
                    <IconClipboard className="h-3.5 w-3.5" />
                  </Button>
                  <Button
                    variant="ghost"
                    size="icon"
                    className="h-7 w-7"
                    onClick={() => window.open(`https://${formSubdomain.domain}`, '_blank')}
                  >
                    <IconSquareArrowOutTopLeft className="h-3.5 w-3.5" />
                  </Button>
                  <Button
                    variant="ghost"
                    size="icon"
                    className="h-7 w-7 text-danger hover:text-danger"
                    onClick={handleRemoveSubdomain}
                    disabled={isRemovingSubdomain}
                  >
                    {isRemovingSubdomain 
                      ? <IconLoader className="h-3.5 w-3.5 animate-spin" />
                      : <IconTrashCan className="h-3.5 w-3.5" />
                    }
                  </Button>
                </div>
              </div>
            ) : (
              <div className="rounded-lg border p-4 space-y-3">
                <p className="text-sm font-medium">Choose your subdomain</p>
                <div className="flex gap-2">
                  <div className="flex items-center flex-1 gap-0">
                    <Input
                      placeholder="feedback"
                      value={subdomainInput}
                      onChange={(e) => setSubdomainInput(e.target.value.toLowerCase().replace(/[^a-z0-9-]/g, ''))}
                      className="rounded-r-none"
                    />
                    <div className="flex items-center px-3 h-9 bg-default border border-l-0 rounded-r-md text-sm text-muted whitespace-nowrap">
                      .zevform.com
                    </div>
                  </div>
                  <Button onClick={handleSetupSubdomain} disabled={isCreatingSubdomain || !subdomainInput.trim()}>
                    {isCreatingSubdomain ? <IconLoader className="h-4 w-4 animate-spin" /> : 'Activate'}
                  </Button>
                </div>
                {subdomainInput && (
                  <p className="text-xs text-muted">
                    Your form will be available at <span className="font-medium text-foreground">https://{subdomainInput}.zevform.com</span>
                  </p>
                )}
              </div>
            )}
          </div>
        )

        // Show upgrade prompt for custom domains (free users)
        if (noCustomDomains) {
          return (
            <div className="space-y-6">
              {subdomainSection}

              <Separator />

              <div className="flex items-center justify-between">
                <div>
                  <h2 className="text-lg font-semibold">Custom Domain</h2>
                  <p className="text-sm text-muted mt-1">
                    Serve this form on your own domain with a custom URL.
                  </p>
                </div>
                <Chip size="sm" className="bg-accent-soft text-accent-soft-foreground">
                  <IconLock className="w-3 h-3 mr-1" />
                  PRO
                </Chip>
              </div>

              <div className="rounded-lg border border-dashed border-accent/30 bg-accent/5 p-8 text-center">
                <div className="w-16 h-16 rounded-full bg-accent/10 flex items-center justify-center mx-auto mb-4">
                  <IconCrown className="w-8 h-8 text-accent" />
                </div>
                <h3 className="text-lg font-semibold mb-2">Upgrade to Pro</h3>
                <p className="text-sm text-muted mb-6 max-w-sm mx-auto">
                  Custom domains are a Pro feature. Upgrade to serve your forms on your own branded domain.
                </p>
                <Button onClick={() => router.push('/billing')}>
                  Upgrade to Pro
                </Button>
              </div>

              {/* Still show the default URL */}
              <div className="rounded-lg border p-4 space-y-3">
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-2">
                    <IconGlobe className="h-5 w-5 text-muted" />
                    <span className="font-medium">Default URL</span>
                  </div>
                  <Chip size="sm" color="success">
                    <IconCircleCheck className="h-3 w-3 mr-1" />
                    Active
                  </Chip>
                </div>
                <div className="flex items-center gap-2 bg-default/50 rounded-md px-3 py-2">
                  <code className="text-sm flex-1">
                    {`https://zevform.com/f/${form.short_id || form.id}`}
                  </code>
                  <Button
                    variant="ghost"
                    size="icon"
                    className="h-7 w-7"
                    onClick={() => {
                      navigator.clipboard.writeText(`https://zevform.com/f/${form.short_id || form.id}`)
                      toast.success('URL copied to clipboard')
                    }}
                  >
                    <IconClipboard className="h-3.5 w-3.5" />
                  </Button>
                </div>
              </div>
            </div>
          )
        }

        return (
          <div className="space-y-6">
            {subdomainSection}

            <Separator />

            <div className="flex items-center justify-between">
              <div>
                <h2 className="text-lg font-semibold">Custom Domain</h2>
                <p className="text-sm text-muted mt-1">
                  Serve this form on your own domain with a custom URL.
                </p>
              </div>
              <Badge className="bg-accent text-accent-foreground text-[10px] px-1.5 py-0">
                PRO
              </Badge>
            </div>

            {/* Current Domain Status */}
            <div className="rounded-lg border p-4 space-y-3">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <IconGlobe className="h-5 w-5 text-muted" />
                  <span className="font-medium">Default URL</span>
                </div>
                <Chip size="sm" color="success">
                  <IconCircleCheck className="h-3 w-3 mr-1" />
                  Active
                </Chip>
              </div>
              <div className="flex items-center gap-2 bg-default/50 rounded-md px-3 py-2">
                <code className="text-sm flex-1">
                  {`https://zevform.com/f/${form.short_id || form.id}`}
                </code>
                <Button
                  variant="ghost"
                  size="icon"
                  className="h-7 w-7"
                  onClick={() => {
                    navigator.clipboard.writeText(`https://zevform.com/f/${form.short_id || form.id}`)
                    toast.success('URL copied to clipboard')
                  }}
                >
                  <IconClipboard className="h-3.5 w-3.5" />
                </Button>
              </div>
            </div>

            <Separator />

            {/* Custom Domain URLs */}
            <div className="space-y-4">
              <div className="flex items-center justify-between">
                <h3 className="font-medium">Custom Domain URLs</h3>
                {isLoadingDomains && <IconLoader className="h-4 w-4 animate-spin" />}
              </div>

              {verifiedDomains.length === 0 ? (
                <div className="rounded-lg border border-dashed p-6 text-center">
                  <IconGlobe className="h-10 w-10 mx-auto mb-3 text-muted/40" />
                  <p className="text-sm text-muted mb-2">No verified domains yet</p>
                  <p className="text-xs text-muted mb-4">
                    Add and verify a custom domain in workspace settings first
                  </p>
                  <Button
                    variant="outline"
                    size="sm"
                    onClick={() => window.location.href = '/home?settings=domains'}
                  >
                    <IconSettingsGear1 className="h-3.5 w-3.5 mr-1.5" />
                    Manage Domains
                  </Button>
                </div>
              ) : (
                <>
                  {/* Add new URL */}
                  <div className="rounded-lg border p-4 space-y-3">
                    <p className="text-sm font-medium">Add Custom URL</p>
                    <div className="flex gap-2">
                      <Select value={selectedDomain} onValueChange={setSelectedDomain}>
                        <SelectTrigger className="w-45">
                          <SelectValue placeholder="Select domain" />
                        </SelectTrigger>
                        <SelectContent>
                          {verifiedDomains.map(domain => (
                            <SelectItem key={domain.id} value={domain.id}>
                              {domain.domain}
                            </SelectItem>
                          ))}
                        </SelectContent>
                      </Select>
                      <div className="flex items-center gap-1 flex-1">
                        <span className="text-sm text-muted">/</span>
                        <Input
                          placeholder="contact"
                          value={domainSlug}
                          onChange={(e) => setDomainSlug(e.target.value.toLowerCase().replace(/[^a-z0-9-]/g, ''))}
                          className="flex-1"
                        />
                      </div>
                      <Button onClick={handleSaveDomainUrl} disabled={isSavingDomainUrl}>
                        {isSavingDomainUrl ? <IconLoader className="h-4 w-4 animate-spin" /> : 'Add'}
                      </Button>
                    </div>
                    <p className="text-xs text-muted">
                      Example: {selectedDomain ? getDomainName(selectedDomain) : 'yourdomain.com'}/{domainSlug || 'contact'}
                    </p>
                  </div>

                  {/* Existing URLs for this form */}
                  {formDomainUrls.length > 0 && (
                    <div className="space-y-2">
                      <p className="text-sm font-medium">Active URLs for this form</p>
                      <div className="rounded-lg border divide-y">
                        {formDomainUrls.map(url => (
                          <div key={url.id} className="flex items-center justify-between p-3">
                            <div className="flex items-center gap-2">
                              <LinkIcon className="h-4 w-4 text-muted" />
                              <code className="text-sm">{getDomainName(url.domain_id)}/{url.slug}</code>
                            </div>
                            <div className="flex items-center gap-1">
                              <Button
                                variant="ghost"
                                size="icon"
                                className="h-7 w-7"
                                onClick={() => {
                                  navigator.clipboard.writeText(`https://${getDomainName(url.domain_id)}/${url.slug}`)
                                  toast.success('URL copied')
                                }}
                              >
                                <IconClipboard className="h-3.5 w-3.5" />
                              </Button>
                              <Button
                                variant="ghost"
                                size="icon"
                                className="h-7 w-7"
                                onClick={() => window.open(`https://${getDomainName(url.domain_id)}/${url.slug}`, '_blank')}
                              >
                                <IconSquareArrowOutTopLeft className="h-3.5 w-3.5" />
                              </Button>
                              <Button
                                variant="ghost"
                                size="icon"
                                className="h-7 w-7 text-danger hover:text-danger"
                                onClick={() => handleDeleteDomainUrl(url.id)}
                              >
                                <IconTrashCan className="h-3.5 w-3.5" />
                              </Button>
                            </div>
                          </div>
                        ))}
                      </div>
                    </div>
                  )}
                </>
              )}
            </div>

            <Separator />

            {/* Link to domain management */}
            <div className="flex items-center justify-between p-4 rounded-lg bg-default/50">
              <div>
                <p className="text-sm font-medium">Need to add more domains?</p>
                <p className="text-xs text-muted">Manage all your domains from workspace settings</p>
              </div>
              <Button variant="outline" size="sm" onClick={() => window.location.href = '/home?settings=domains'}>
                <IconSettingsGear1 className="h-3.5 w-3.5 mr-1.5" />
                Manage Domains
              </Button>
            </div>
          </div>
        )

      case 'language':
        return (
          <div className="space-y-6">
            <h2 className="text-lg font-semibold">Language Settings</h2>

            {/* Default Language */}
            <div className="flex items-center justify-between gap-4 py-4 border rounded-lg px-4">
              <div className="min-w-0 flex-1">
                <p className="font-medium">Form&apos;s default language</p>
                <p className="text-sm text-muted mt-1">
                  This will make all the system messages in your form in that language.
                </p>
              </div>
              <Select
                value={settings.language || 'en'}
                onValueChange={(value) => handleUpdateSetting('language', value)}
              >
                <SelectTrigger className="w-40 shrink-0">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  {languages.map((lang) => (
                    <SelectItem key={lang.code} value={lang.code}>
                      <span className="flex items-center gap-2">
                        <span>{lang.flag}</span>
                        <span>{lang.name}</span>
                      </span>
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>

            {/* Info Banner */}
            <div className="rounded-lg bg-accent-soft p-4 flex gap-3">
              <IconCircleInfo className="h-5 w-5 text-accent shrink-0 mt-0.5" />
              <p className="text-sm text-accent-soft-foreground">
                Please note that changing the default language here won&apos;t affect any text that you
                have entered from the builder like question title, button texts etc. You have to write
                them yourself in the language of your choice.
              </p>
            </div>

            {/* Multi-language */}
            <div className="space-y-4">
              <div className="flex items-center gap-2">
                <h3 className="font-medium">Add multiple languages</h3>
                <Badge className="bg-accent text-accent-foreground text-[10px] px-1.5 py-0">
                  PRO
                </Badge>
              </div>
              <p className="text-sm text-muted">
                Here you can add multiple languages to your form. All the translations will be done
                on the basis of the default language you have selected above.
              </p>

              <Select>
                <SelectTrigger>
                  <SelectValue placeholder="+ Add language" />
                </SelectTrigger>
                <SelectContent>
                  {languages.map((lang) => (
                    <SelectItem key={lang.code} value={lang.code}>
                      <span className="flex items-center gap-2">
                        <span>{lang.flag}</span>
                        <span>{lang.name}</span>
                      </span>
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
          </div>
        )

      default:
        return null
    }
  }

  return (
    <Sheet open={open} onOpenChange={(o) => !o && onClose()}>
      <SheetContent className="w-full sm:max-w-3xl p-0">
        <SheetHeader className="px-6 py-3 border-b border-border/40">
          <div className="flex items-center justify-between pr-8">
            <SheetTitle className="text-[14px]">Form Settings</SheetTitle>
            {isDirty && (
              <Chip size="sm" color="warning">Unsaved changes</Chip>
            )}
          </div>
        </SheetHeader>

        <div className="flex h-[calc(100vh-57px)]">
          {/* Sidebar */}
          <div className="w-48 border-r border-border/40 p-3 space-y-0.5">
            {settingsTabs.map((tab) => (
              <button
                key={tab.id}
                onClick={() => setActiveTab(tab.id)}
                className={cn(
                  'w-full text-left px-3 py-1.5 rounded-xl text-[13px] transition-colors border',
                  activeTab === tab.id
                    ? 'bg-default/60 border-border/60 text-foreground font-medium'
                    : 'border-transparent text-muted hover:bg-default/40 hover:text-foreground'
                )}
              >
                <span className="block">{tab.label}</span>
                {tab.sublabel && (
                  <span className="block text-[11px] opacity-70">{tab.sublabel}</span>
                )}
              </button>
            ))}
          </div>

          {/* Content */}
          <ScrollArea className="flex-1">
            <div className="p-6">{renderContent()}</div>
          </ScrollArea>
        </div>
      </SheetContent>
    </Sheet>
  )
}
