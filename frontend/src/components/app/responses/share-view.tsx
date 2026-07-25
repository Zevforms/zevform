'use client'

import { useState } from 'react'
import { useRouter } from 'next/navigation'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { IconClipboard, IconCheckmark1, IconStar, IconCode, IconLock } from '@central-icons-react/round-outlined-radius-3-stroke-1.5'
import { cn } from '@/lib/utils'
import { useProFeature } from '@/components/app/pro-feature-gate'
import type { Form } from '@/types/database'

interface ShareViewProps {
  form: Form
  formUrl: string
}

type EmbedType = 'standard' | 'popup' | 'fullpage'

export function ShareView({ form, formUrl }: ShareViewProps) {
  const router = useRouter()
  const [copied, setCopied] = useState(false)
  const [selectedEmbed, setSelectedEmbed] = useState<EmbedType>('standard')
  const [embedCopied, setEmbedCopied] = useState(false)
  const { shouldDisable: noCustomOgImage } = useProFeature('customOgImage')

  const handleCopy = async () => {
    await navigator.clipboard.writeText(formUrl)
    setCopied(true)
    setTimeout(() => setCopied(false), 2000)
  }

  const getEmbedCode = (type: EmbedType) => {
    switch (type) {
      case 'standard':
        return `<iframe 
  src="${formUrl}" 
  width="100%" 
  height="500" 
  frameborder="0" 
  marginheight="0" 
  marginwidth="0"
  title="${form.title}"
></iframe>`
      case 'popup':
        return `<script src="https://zevform.com/embed.js"></script>
<button onclick="Zevform.openPopup('${form.id}')">
  Open Form
</button>`
      case 'fullpage':
        return `<iframe 
  src="${formUrl}" 
  width="100%" 
  height="100%" 
  style="position:fixed;top:0;left:0;border:none;"
  title="${form.title}"
></iframe>`
    }
  }

  const handleCopyEmbed = async () => {
    await navigator.clipboard.writeText(getEmbedCode(selectedEmbed))
    setEmbedCopied(true)
    setTimeout(() => setEmbedCopied(false), 2000)
  }

  return (
    <div className="space-y-8">
      {/* Share Link & Preview */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Share Link */}
        <div className="border border-border/40 rounded-2xl bg-white dark:bg-surface p-5">
          <h2 className="text-[15px] font-semibold mb-1">Share Link</h2>
          <p className="text-[12px] text-muted/60 mb-4 leading-relaxed">
            Copy this link to share your form via social media, messaging, or email.
          </p>
          
          <div className="flex gap-2 mb-2">
            <Input
              value={formUrl}
              readOnly
              className="font-mono text-[12px] h-8"
            />
            <Button onClick={handleCopy} size="sm" className="h-8 shrink-0 text-[12px] rounded-lg">
              {copied ? (
                <>
                  <IconCheckmark1 className="h-3.5 w-3.5 mr-1" />
                  Copied
                </>
              ) : (
                <>
                  <IconClipboard className="h-3.5 w-3.5 mr-1" />
                  Copy
                </>
              )}
            </Button>
          </div>
          
          <a 
            href="/domains" 
            className="text-[12px] text-accent hover:underline"
          >
            Use custom domain
          </a>
        </div>

        {/* Link Preview */}
        <div className="border border-border/40 rounded-2xl bg-white dark:bg-surface p-5">
          <div className="flex items-center justify-between mb-1">
            <h2 className="text-[15px] font-semibold">Link Preview</h2>
            <span 
              className={cn(
                "text-[10px] px-1.5 py-0.5 rounded font-medium inline-flex items-center gap-0.5 cursor-pointer",
                noCustomOgImage ? "bg-pink-100 text-pink-600" : "bg-accent/10 text-accent"
              )}
              onClick={() => router.push(noCustomOgImage ? '/billing' : `/forms/${form.id}/settings?tab=link`)}
            >
              {noCustomOgImage && <IconLock className="w-2.5 h-2.5" />}
              Customize
            </span>
          </div>
          <p className="text-[12px] text-muted/60 mb-4 leading-relaxed">
            How your form appears when shared on social media and search engines.
          </p>

          <div className="border border-border/40 rounded-lg p-3 bg-default/20">
            <div className="flex items-center gap-1.5 mb-1.5">
              <IconStar className="h-3 w-3 text-muted/50" />
              <span className="text-[11px] text-muted/60">zevform.com</span>
            </div>
            <a 
              href={formUrl} 
              target="_blank" 
              rel="noopener noreferrer"
              className="text-[13px] text-accent hover:underline font-medium block mb-0.5"
            >
              {form.title}
            </a>
            <p className="text-[11px] text-muted/60">
              Made with Zevform
            </p>
          </div>
        </div>
      </div>

      {/* Embed Form */}
      <div className="border border-border/40 rounded-2xl bg-white dark:bg-surface p-5">
        <h2 className="text-[15px] font-semibold mb-1">Embed Form</h2>
        <p className="text-[12px] text-muted/60 mb-4">
          Embed your form into your own website.
        </p>

        <div className="grid grid-cols-3 gap-3 mb-4">
          {/* Standard */}
          <button
            onClick={() => setSelectedEmbed('standard')}
            className={cn(
              "border rounded-lg p-3 transition-colors text-left",
              selectedEmbed === 'standard' 
                ? "border-accent bg-accent/5" 
                : "border-border/40 hover:border-border/60"
            )}
          >
            <div className="aspect-4/3 bg-default/50 rounded mb-2 p-2.5 flex flex-col">
              <div className="flex gap-0.5 mb-2">
                <div className="w-1.5 h-1.5 rounded-full bg-default/20" />
                <div className="w-1.5 h-1.5 rounded-full bg-default/20" />
                <div className="w-1.5 h-1.5 rounded-full bg-default/20" />
              </div>
              <div className="flex-1 flex flex-col gap-1">
                <div className="h-1.5 bg-default/15 rounded w-3/4" />
                <div className="h-1.5 bg-default/15 rounded w-1/2" />
                <div className="flex-1 border border-dashed border-accent/30 rounded mt-1 flex items-center justify-center">
                  <div className="w-5 h-5 bg-accent/15 rounded" />
                </div>
              </div>
            </div>
            <div className="text-[12px] font-medium text-center">Standard</div>
          </button>

          {/* Popup */}
          <button
            onClick={() => setSelectedEmbed('popup')}
            className={cn(
              "border rounded-lg p-3 transition-colors text-left",
              selectedEmbed === 'popup' 
                ? "border-accent bg-accent/5" 
                : "border-border/40 hover:border-border/60"
            )}
          >
            <div className="aspect-4/3 bg-default/50 rounded mb-2 p-2.5 flex flex-col">
              <div className="flex gap-0.5 mb-2">
                <div className="w-1.5 h-1.5 rounded-full bg-default/20" />
                <div className="w-1.5 h-1.5 rounded-full bg-default/20" />
                <div className="w-1.5 h-1.5 rounded-full bg-default/20" />
              </div>
              <div className="flex-1 flex flex-col gap-1 relative">
                <div className="h-1.5 bg-default/15 rounded w-3/4" />
                <div className="h-1.5 bg-default/15 rounded w-1/2" />
                <div className="absolute bottom-0 right-0 w-7 h-7 bg-accent/15 rounded border border-accent/30 flex items-center justify-center">
                  <div className="w-3 h-3 bg-accent/30 rounded" />
                </div>
              </div>
            </div>
            <div className="text-[12px] font-medium text-center">Popup</div>
          </button>

          {/* Full page */}
          <button
            onClick={() => setSelectedEmbed('fullpage')}
            className={cn(
              "border rounded-lg p-3 transition-colors text-left",
              selectedEmbed === 'fullpage' 
                ? "border-accent bg-accent/5" 
                : "border-border/40 hover:border-border/60"
            )}
          >
            <div className="aspect-4/3 bg-accent/10 rounded mb-2 p-2.5 flex flex-col">
              <div className="flex gap-0.5 mb-2">
                <div className="w-1.5 h-1.5 rounded-full bg-accent/30" />
                <div className="w-1.5 h-1.5 rounded-full bg-accent/30" />
                <div className="w-1.5 h-1.5 rounded-full bg-accent/30" />
              </div>
              <div className="flex-1 flex items-center justify-center">
                <div className="w-8 h-8 bg-accent/20 rounded" />
              </div>
            </div>
            <div className="text-[12px] font-medium text-center">Full page</div>
          </button>
        </div>

        {/* Embed code */}
        <div className="bg-default/30 border border-border/40 rounded-lg p-3">
          <div className="flex items-center justify-between mb-2">
            <div className="flex items-center gap-1.5 text-[12px] text-muted/70">
              <IconCode className="h-3.5 w-3.5" />
              Embed code
            </div>
            <Button 
              variant="outline" 
              size="sm"
              className="h-7 text-[11px] rounded-md"
              onClick={handleCopyEmbed}
            >
              {embedCopied ? (
                <>
                  <IconCheckmark1 className="h-3 w-3 mr-1" />
                  Copied
                </>
              ) : (
                <>
                  <IconClipboard className="h-3 w-3 mr-1" />
                  Copy
                </>
              )}
            </Button>
          </div>
          <pre className="text-[11px] font-mono bg-background rounded p-2.5 overflow-x-auto leading-relaxed">
            {getEmbedCode(selectedEmbed)}
          </pre>
        </div>
      </div>
    </div>
  )
}
