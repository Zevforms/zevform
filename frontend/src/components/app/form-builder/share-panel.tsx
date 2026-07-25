'use client'

import { useState } from 'react'
import { useFormBuilder } from '@/store/form-builder'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Badge } from '@/components/ui/badge'
import { ScrollArea } from '@/components/ui/scroll-area'
import { Separator } from '@/components/ui/separator'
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
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog'
import { IconClipboard, IconCheckmark1, IconSquareArrowOutTopLeft, IconFacebook, IconLinkedin, IconQrCode, IconSettingsSliderVer } from '@central-icons-react/round-outlined-radius-3-stroke-1.5'
import { toast, Chip } from '@heroui/react'

interface SharePanelProps {
  open: boolean
  onClose: () => void
}

type EmbedType = 'inline' | 'popup' | 'slider' | 'popover' | 'side-tab'
type EmbedFormat = 'js' | 'html' | 'react'


// Lightweight syntax highlighter for the HTML/JS embed snippets (Tokyo-night palette)
function highlightCode(code: string): React.ReactNode[] {
  const out: React.ReactNode[] = []
  const re = /(<\/?)([a-zA-Z][\w-]*)|(\/?>)|("[^"]*"|'[^']*')|(=)|([a-zA-Z][\w-]*)|(\s+|.)/g
  let m: RegExpExecArray | null
  let i = 0
  while ((m = re.exec(code))) {
    const key = i++
    if (m[1] !== undefined) {
      out.push(<span key={key} className="text-white/40">{m[1]}</span>)
      out.push(<span key={`${key}-tag`} className="text-[#7dcfff]">{m[2]}</span>)
    } else if (m[3]) {
      out.push(<span key={key} className="text-white/40">{m[3]}</span>)
    } else if (m[4]) {
      out.push(<span key={key} className="text-[#9ece6a]">{m[4]}</span>)
    } else if (m[5]) {
      out.push(<span key={key} className="text-white/40">=</span>)
    } else if (m[6]) {
      out.push(<span key={key} className="text-[#bb9af7]">{m[6]}</span>)
    } else {
      out.push(<span key={key} className="text-white/80">{m[7]}</span>)
    }
  }
  return out
}

function CodeBlock({ code, onCopy }: { code: string; onCopy: (code: string) => void }) {
  const [copiedBlock, setCopiedBlock] = useState(false)

  const handleClick = () => {
    onCopy(code)
    setCopiedBlock(true)
    setTimeout(() => setCopiedBlock(false), 2000)
  }

  return (
    <div className="relative group">
      <pre className="bg-[#1a1b26] border border-white/10 p-4 pr-12 rounded-xl font-mono text-[12.5px] leading-relaxed overflow-x-auto">
        <code className="whitespace-pre-wrap break-all">{highlightCode(code)}</code>
      </pre>
      <button
        onClick={handleClick}
        title="Copy code"
        className="absolute top-2.5 right-2.5 h-7 w-7 rounded-lg flex items-center justify-center bg-white/10 text-white/70 hover:bg-white/20 hover:text-white transition-colors"
      >
        {copiedBlock ? (
          <IconCheckmark1 className="h-3.5 w-3.5 text-[#9ece6a]" />
        ) : (
          <IconClipboard className="h-3.5 w-3.5" />
        )}
      </button>
    </div>
  )
}

export function SharePanel({ open, onClose }: SharePanelProps) {
  const { form } = useFormBuilder()
  const [copied, setCopied] = useState(false)
  const [embedType, setEmbedType] = useState<EmbedType>('inline')
  const [embedFormat, setEmbedFormat] = useState<EmbedFormat>('js')
  const [showQRCode, setShowQRCode] = useState(false)
  const [embedWidth, setEmbedWidth] = useState('100%')
  const [embedHeight, setEmbedHeight] = useState('700')
  const [showConfigureDialog, setShowConfigureDialog] = useState(false)

  // Use short_id if available, otherwise fall back to id
  const formIdentifier = form.short_id || form.id

  const formUrl = typeof window !== 'undefined' 
    ? `${window.location.origin}/f/${formIdentifier}`
    : `/f/${formIdentifier}`

  const appDomain = typeof window !== 'undefined'
    ? window.location.origin
    : 'https://app.zevform.com'

  const handleCopyLink = async () => {
    await navigator.clipboard.writeText(formUrl)
    setCopied(true)
    toast.success('Link copied to clipboard')
    setTimeout(() => setCopied(false), 2000)
  }

  const handleCopyCode = async (code: string) => {
    await navigator.clipboard.writeText(code)
    toast.success('Code copied to clipboard')
  }

  const openInNewTab = () => {
    window.open(formUrl, '_blank')
  }

  const shareOnFacebook = () => {
    window.open(`https://www.facebook.com/sharer/sharer.php?u=${encodeURIComponent(formUrl)}`, '_blank')
  }

  const shareOnTwitter = () => {
    window.open(`https://twitter.com/intent/tweet?url=${encodeURIComponent(formUrl)}&text=${encodeURIComponent(`Check out my form: ${form.title}`)}`, '_blank')
  }

  const shareOnLinkedIn = () => {
    window.open(`https://www.linkedin.com/sharing/share-offsite/?url=${encodeURIComponent(formUrl)}`, '_blank')
  }

  const getEmbedCode = () => {
    switch (embedType) {
      case 'inline':
        return `<div data-zevform-embed data-form='${formIdentifier}' data-width='${embedWidth}' data-height='${embedHeight}'></div>`
      case 'popup':
        return `<button data-zevform-popup data-form='${formIdentifier}'>Open Form</button>`
      case 'slider':
        return `<div data-zevform-slider data-form='${formIdentifier}' data-position='right'></div>`
      case 'popover':
        return `<div data-zevform-popover data-form='${formIdentifier}'></div>`
      case 'side-tab':
        return `<div data-zevform-sidetab data-form='${formIdentifier}' data-label='Feedback'></div>`
      default:
        return `<div data-zevform-embed data-form='${formIdentifier}' data-width='${embedWidth}' data-height='${embedHeight}'></div>`
    }
  }

  const getScriptCode = () => {
    return `<script src="${appDomain}/embed.js"></script>`
  }

  const getReactCode = () => {
    switch (embedType) {
      case 'inline':
        return `import { ZevformEmbed } from '@zevform/react'

<ZevformEmbed 
  formId="${formIdentifier}" 
  width="${embedWidth}" 
  height="${embedHeight}" 
/>`
      case 'popup':
        return `import { ZevformPopup } from '@zevform/react'

<ZevformPopup formId="${formIdentifier}">
  <button>Open Form</button>
</ZevformPopup>`
      default:
        return `import { ZevformEmbed } from '@zevform/react'

<ZevformEmbed formId="${formIdentifier}" />`
    }
  }

  const getHTMLCode = () => {
    return `<!DOCTYPE html>
<html>
<head>
  <title>${form.title}</title>
</head>
<body>
  ${getEmbedCode()}
  ${getScriptCode()}
</body>
</html>`
  }

  return (
    <>
      <Sheet open={open} onOpenChange={(o) => !o && onClose()}>
        <SheetContent className="w-full sm:max-w-2xl p-0">
          <SheetHeader className="px-6 py-4 border-b border-border/40">
            <SheetTitle className="text-[14px]">Share Form</SheetTitle>
          </SheetHeader>

          <ScrollArea className="h-[calc(100vh-80px)]">
            <div className="p-6 space-y-8">
              {/* Form URL */}
              <div className="space-y-3">
                <h3 className="text-[11px] font-semibold text-muted uppercase tracking-wider">Share link</h3>
                <div className="flex gap-2">
                  <Input
                    value={formUrl}
                    readOnly
                    className="flex-1 bg-default/40 font-mono text-[13px]"
                  />
                  <Button onClick={handleCopyLink} className="gap-2 h-9 rounded-xl px-4 text-[13px] bg-foreground text-background hover:bg-foreground/90 shrink-0">
                    {copied ? (
                      <IconCheckmark1 className="h-4 w-4" />
                    ) : (
                      <IconClipboard className="h-4 w-4" />
                    )}
                    {copied ? 'Copied' : 'Copy link'}
                  </Button>
                </div>
                <p className="text-[13px] text-muted">
                  Make sure your form is published before you share it to the world.
                </p>
              </div>

              {/* Social Share Icons */}
              <div className="flex items-center gap-2">
                {[
                  { label: 'Open in new tab', onClick: openInNewTab, icon: <IconSquareArrowOutTopLeft className="h-4 w-4" /> },
                  { label: 'Share on Facebook', onClick: shareOnFacebook, icon: <IconFacebook className="h-4 w-4" /> },
                  {
                    label: 'Share on X',
                    onClick: shareOnTwitter,
                    icon: (
                      <svg className="h-4 w-4" viewBox="0 0 24 24" fill="currentColor">
                        <path d="M18.244 2.25h3.308l-7.227 8.26 8.502 11.24H16.17l-5.214-6.817L4.99 21.75H1.68l7.73-8.835L1.254 2.25H8.08l4.713 6.231zm-1.161 17.52h1.833L7.084 4.126H5.117z" />
                      </svg>
                    ),
                  },
                  { label: 'Share on LinkedIn', onClick: shareOnLinkedIn, icon: <IconLinkedin className="h-4 w-4" /> },
                  { label: 'Show QR code', onClick: () => setShowQRCode(true), icon: <IconQrCode className="h-4 w-4" /> },
                ].map((item) => (
                  <Button
                    key={item.label}
                    variant="outline"
                    size="icon"
                    title={item.label}
                    className="h-9 w-9 rounded-xl border-border"
                    onClick={item.onClick}
                  >
                    {item.icon}
                  </Button>
                ))}
              </div>

              <Separator />

              {/* Embed Options */}
              <div className="space-y-4">
                <div className="space-y-1">
                  <h3 className="text-[11px] font-semibold text-muted uppercase tracking-wider">Embed</h3>
                  <p className="text-[13px] text-muted">
                    Works with WordPress, Squarespace, Wix, Shopify, Webflow, Carrd, and all other website builders.
                  </p>
                </div>
                <div className="flex items-center gap-4 flex-wrap">
                  <div className="flex items-center gap-2">
                    <Label className="text-[13px]">Embed in your website as</Label>
                    <Select value={embedType} onValueChange={(v) => setEmbedType(v as EmbedType)}>
                      <SelectTrigger className="w-36 h-9 rounded-xl text-[13px]">
                        <SelectValue />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="inline">Inline embed</SelectItem>
                        <SelectItem value="popup">Popup</SelectItem>
                        <SelectItem value="slider">Slider</SelectItem>
                        <SelectItem value="popover">Popover</SelectItem>
                        <SelectItem value="side-tab">Side tab</SelectItem>
                      </SelectContent>
                    </Select>
                  </div>

                  <div className="flex items-center gap-2">
                    <Label className="text-[13px]">of type</Label>
                    <Select value={embedFormat} onValueChange={(v) => setEmbedFormat(v as EmbedFormat)}>
                      <SelectTrigger className="w-28 h-9 rounded-xl text-[13px]">
                        <SelectValue />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="js">JS embed</SelectItem>
                        <SelectItem value="html">HTML</SelectItem>
                        <SelectItem value="react">React</SelectItem>
                      </SelectContent>
                    </Select>
                  </div>
                </div>

                {/* Embed code block */}
                <CodeBlock
                  code={embedFormat === 'react' ? getReactCode() : (embedFormat === 'html' ? getHTMLCode() : getEmbedCode())}
                  onCopy={handleCopyCode}
                />

                <div className="flex items-center justify-between gap-4">
                  <p className="text-[13px] text-muted">
                    Paste this snippet in your page where you want the form to appear.
                  </p>
                  <Button variant="outline" size="sm" className="h-9 rounded-xl px-4 text-[13px] border-border shrink-0" onClick={() => setShowConfigureDialog(true)}>
                    <IconSettingsSliderVer className="h-4 w-4 mr-1.5" />
                    Configure
                  </Button>
                </div>

                {embedFormat === 'js' && (
                  <>
                    <p className="text-[13px] text-muted">
                      Then include the following script tag below the above tag:
                    </p>

                    <CodeBlock code={getScriptCode()} onCopy={handleCopyCode} />
                  </>
                )}
              </div>

              <Separator />

              {/* Custom Domain */}
              <div className="space-y-2">
                <div className="flex items-center gap-2">
                  <h3 className="text-[11px] font-semibold text-muted uppercase tracking-wider">Custom domain</h3>
                  <Chip size="sm" color="accent">Pro</Chip>
                </div>
                <p className="text-[13px] text-muted">
                  Serve this form on your own domain for a fully branded experience.
                </p>
                <Button variant="outline" size="sm" className="h-9 rounded-xl px-4 text-[13px] border-border" onClick={() => window.open('/domains', '_blank')}>
                  Manage domains
                </Button>
              </div>

              <Separator />

              {/* Link to Settings */}
              <p className="text-[13px] text-muted">
                To change the form title, share image, or favicon go to{' '}
                <button
                  className="text-foreground font-medium hover:underline"
                  onClick={onClose}
                >
                  Form Settings
                </button>
              </p>
            </div>
          </ScrollArea>
        </SheetContent>
      </Sheet>

      {/* QR Code Dialog */}
      <Dialog open={showQRCode} onOpenChange={setShowQRCode}>
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <DialogTitle>QR code</DialogTitle>
          </DialogHeader>
          <div className="flex flex-col items-center justify-center p-8 space-y-4">
            {/* Simple QR code placeholder - in production you'd use a QR library */}
            <div className="w-48 h-48 bg-white p-4 rounded-xl border border-border flex items-center justify-center">
              <div className="w-full h-full bg-default flex items-center justify-center rounded-lg">
                <IconQrCode className="h-24 w-24 text-muted" />
              </div>
            </div>
            <p className="text-[13px] text-muted text-center">
              Scan this QR code to open the form on your mobile device.
            </p>
            <p className="text-xs text-muted text-center font-mono">
              {formUrl}
            </p>
            <Button className="h-9 rounded-xl px-4 text-[13px] bg-foreground text-background hover:bg-foreground/90" onClick={() => toast.info('QR code download coming soon!')}>
              Download QR code
            </Button>
          </div>
        </DialogContent>
      </Dialog>

      {/* Configure Dialog */}
      <Dialog open={showConfigureDialog} onOpenChange={setShowConfigureDialog}>
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <DialogTitle>Configure Embed</DialogTitle>
          </DialogHeader>
          <div className="space-y-4 py-4">
            <div className="space-y-2">
              <Label>Width</Label>
              <Input
                value={embedWidth}
                onChange={(e) => setEmbedWidth(e.target.value)}
                placeholder="100% or 600px"
              />
              <p className="text-xs text-muted">
                Use percentage (100%) or pixels (600px)
              </p>
            </div>
            <div className="space-y-2">
              <Label>Height</Label>
              <Input
                value={embedHeight}
                onChange={(e) => setEmbedHeight(e.target.value)}
                placeholder="700"
              />
              <p className="text-xs text-muted">
                Height in pixels
              </p>
            </div>
            <Button
              className="w-full h-9 rounded-xl text-[13px] bg-foreground text-background hover:bg-foreground/90"
              onClick={() => {
                setShowConfigureDialog(false)
                toast.success('Embed settings updated')
              }}
            >
              Apply
            </Button>
          </div>
        </DialogContent>
      </Dialog>
    </>
  )
}
