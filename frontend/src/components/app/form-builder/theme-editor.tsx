'use client'

import { useMemo, useState } from 'react'
import { IconCheckmark1, IconColorPalette, IconAlignmentLeft, IconAlignmentCenter, IconAlignmentRight, IconTrashCan, IconCloudUpload, IconLoader } from '@central-icons-react/round-outlined-radius-3-stroke-1.5'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { ScrollArea } from '@/components/ui/scroll-area'
import { Switch } from '@/components/ui/switch'
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs'
import { toast, ColorField, ColorSwatch, ColorPicker, ColorArea, ColorSlider, Label as HeroLabel, parseColor, type Color } from '@heroui/react'
import { Separator } from '@/components/ui/separator'
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select'
import { cn } from '@/lib/utils'
import { useFormBuilder } from '@/store/form-builder'
import { apiFetch } from '@/lib/api'
import {
  themePresets,
  fontOptions,
  buttonStyles,
  type FormTheme,
} from '@/lib/themes'

function ThemeColorField({
  label,
  value,
  onChange,
}: {
  label: string
  value: string
  onChange: (hex: string) => void
}) {
  const parsed = useMemo(() => {
    try {
      return value ? parseColor(value) : null
    } catch {
      return null
    }
  }, [value])

  const handleChange = (c: Color | null) => {
    if (c) onChange(c.toString('hex').toLowerCase())
  }

  return (
    <div className="w-full space-y-1">
      <HeroLabel className="text-[10px] text-muted">{label}</HeroLabel>
      <div className="flex items-center gap-2">
        {/* Visual picker — click the swatch */}
        <ColorPicker aria-label={`Pick ${label}`} value={parsed ?? '#ffffff'} onChange={handleChange}>
          <ColorPicker.Trigger>
            <ColorSwatch size="sm" />
          </ColorPicker.Trigger>
          <ColorPicker.Popover>
            <ColorArea
              aria-label="Color area"
              className="max-w-full"
              colorSpace="hsb"
              xChannel="saturation"
              yChannel="brightness"
            >
              <ColorArea.Thumb />
            </ColorArea>
            <ColorSlider aria-label="Hue" channel="hue" className="gap-1 px-1" colorSpace="hsb">
              <ColorSlider.Track>
                <ColorSlider.Thumb />
              </ColorSlider.Track>
            </ColorSlider>
          </ColorPicker.Popover>
        </ColorPicker>

        {/* Hex input */}
        <ColorField aria-label={label} value={parsed} onChange={handleChange} className="flex-1">
          <ColorField.Group className="shadow-none border border-border">
            <ColorField.Input className="font-mono text-xs" />
          </ColorField.Group>
        </ColorField>
      </div>
    </div>
  )
}

export function ThemeEditor() {
  const { form, updateSettings } = useFormBuilder()
  const theme = (form.settings.theme || {}) as FormTheme
  const [isUploading, setIsUploading] = useState(false)

  const updateTheme = (updates: Partial<FormTheme>) => {
    updateSettings({
      theme: {
        ...theme,
        ...updates,
      },
    })
  }

  const applyPreset = (preset: typeof themePresets[0]) => {
    updateSettings({
      theme: preset.theme,
    })
  }

  const updateFormSettings = (updates: Record<string, unknown>) => {
    updateSettings(updates)
  }

  return (
    <aside className="w-72 bg-white dark:bg-surface border-l border-border/40 flex flex-col">
      <div className="p-4 border-b border-border/40 flex items-center gap-2">
        <IconColorPalette className="w-4 h-4 text-muted/70" />
        <h2 className="font-semibold text-[13px] text-foreground">Design</h2>
      </div>

      <Tabs defaultValue="customize" className="flex-1 flex flex-col">
        <TabsList className="mx-4 mt-3 w-auto [&_[data-slot=tabs-list]]:w-full [&_[role=tab]]:flex-1">
          <TabsTrigger value="customize" className="text-xs justify-center">Customize</TabsTrigger>
          <TabsTrigger value="themes" className="text-xs justify-center">Themes</TabsTrigger>
          <TabsTrigger value="preview" className="text-xs justify-center">Preview</TabsTrigger>
        </TabsList>

        <ScrollArea className="flex-1">
          <TabsContent value="themes" className="p-4 pt-2 mt-0">
            <div className="grid grid-cols-2 gap-2">
              {themePresets.map((preset) => (
                <button
                  key={preset.id}
                  onClick={() => applyPreset(preset)}
                  className={cn(
                    'relative p-3 rounded-lg border-2 transition-all hover:border-foreground/30',
                    theme.primaryColor === preset.theme.primaryColor &&
                    theme.backgroundColor === preset.theme.backgroundColor
                      ? 'border-foreground'
                      : 'border-border'
                  )}
                  style={{ backgroundColor: preset.preview.bg }}
                >
                  <div className="space-y-2">
                    <div
                      className="w-full h-2 rounded"
                      style={{ backgroundColor: preset.preview.primary }}
                    />
                    <div
                      className="w-3/4 h-1.5 rounded opacity-60"
                      style={{ backgroundColor: preset.preview.text }}
                    />
                    <div
                      className="w-1/2 h-1.5 rounded opacity-40"
                      style={{ backgroundColor: preset.preview.text }}
                    />
                  </div>
                  <p
                    className="text-[10px] font-medium mt-2 text-center"
                    style={{ color: preset.preview.text }}
                  >
                    {preset.name}
                  </p>
                  {theme.primaryColor === preset.theme.primaryColor &&
                    theme.backgroundColor === preset.theme.backgroundColor && (
                      <div className="absolute top-1 right-1">
                        <IconCheckmark1 className="w-3 h-3" style={{ color: preset.preview.primary }} />
                      </div>
                    )}
                </button>
              ))}
            </div>
          </TabsContent>

          <TabsContent value="customize" className="p-4 pt-3 mt-0 space-y-4">
            {/* Colors Section */}
            <div className="space-y-2.5">
              <h3 className="text-[11px] font-semibold text-muted uppercase tracking-wider">
                Colors
              </h3>
              <div className="space-y-3">
                {([
                  { key: 'primaryColor', label: 'Primary Color' },
                  { key: 'backgroundColor', label: 'Background Color' },
                  { key: 'textColor', label: 'Text Color' },
                  { key: 'buttonColor', label: 'Button Color' },
                  { key: 'buttonTextColor', label: 'Button Text Color' },
                ] as { key: keyof FormTheme; label: string }[]).map(({ key, label }) => (
                  <ThemeColorField
                    key={key}
                    label={label}
                    value={(theme[key] as string) || ''}
                    onChange={(hex) => updateTheme({ [key]: hex } as Partial<FormTheme>)}
                  />
                ))}
              </div>
            </div>

            <Separator />

            {/* Typography & Buttons Row */}
            <div className="space-y-2.5">
              <h3 className="text-[11px] font-semibold text-muted uppercase tracking-wider">
                Typography & Buttons
              </h3>
              <div className="space-y-3">
                {/* Font and Alignment in one row */}
                <div className="flex items-end gap-3">
                  <div className="flex-1 space-y-1">
                    <Label className="text-[10px] text-muted">Font</Label>
                    <Select
                      value={theme.fontFamily}
                      onValueChange={(value) => updateTheme({ fontFamily: value })}
                    >
                      <SelectTrigger className="h-8 text-xs w-full">
                        <SelectValue />
                      </SelectTrigger>
                      <SelectContent>
                        {fontOptions.map((font) => (
                          <SelectItem
                            key={font.value}
                            value={font.value}
                            style={{ fontFamily: font.value }}
                          >
                            {font.label}
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  </div>
                  <div className="flex border border-border/40 rounded-lg overflow-hidden">
                    <button
                      onClick={() => updateTheme({ questionAlignment: 'left' })}
                      className={cn(
                        'p-2 transition-all',
                        (theme.questionAlignment || 'left') === 'left'
                          ? 'bg-foreground/10'
                          : 'hover:bg-default'
                      )}
                      title="Left"
                    >
                      <IconAlignmentLeft className="w-4 h-4" />
                    </button>
                    <button
                      onClick={() => updateTheme({ questionAlignment: 'center' })}
                      className={cn(
                        'p-2 transition-all border-x border-border/40',
                        theme.questionAlignment === 'center'
                          ? 'bg-foreground/10'
                          : 'hover:bg-default'
                      )}
                      title="Center"
                    >
                      <IconAlignmentCenter className="w-4 h-4" />
                    </button>
                    <button
                      onClick={() => updateTheme({ questionAlignment: 'right' })}
                      className={cn(
                        'p-2 transition-all',
                        theme.questionAlignment === 'right'
                          ? 'bg-foreground/10'
                          : 'hover:bg-default'
                      )}
                      title="Right"
                    >
                      <IconAlignmentRight className="w-4 h-4" />
                    </button>
                  </div>
                </div>
                
                {/* Button Style */}
                <div className="space-y-1">
                  <Label className="text-[10px] text-muted">Button Style</Label>
                  <Tabs
                    value={theme.buttonStyle || 'rounded'}
                    onValueChange={(value) => updateTheme({ buttonStyle: value as FormTheme['buttonStyle'] })}
                  >
                    <TabsList className="w-full">
                      {buttonStyles.map((style) => (
                        <TabsTrigger key={style.value} value={style.value} className="flex-1 text-xs">
                          {style.label}
                        </TabsTrigger>
                      ))}
                    </TabsList>
                  </Tabs>
                </div>
              </div>
            </div>

            <Separator />

            {/* Background Image Section */}
            <div className="space-y-2.5">
              <h3 className="text-[11px] font-semibold text-muted uppercase tracking-wider">
                Background Image
              </h3>
              
              <div className="space-y-3">
                {theme.backgroundImage ? (
                  <>
                    <div className="space-y-1">
                      <Label className="text-[10px] text-muted">Cover Image</Label>
                      <div className="relative">
                        <div 
                          className="w-full h-24 rounded-lg bg-cover bg-center border border-border/40"
                          style={{ backgroundImage: `url(${theme.backgroundImage})` }}
                        />
                        <Button
                          variant="destructive"
                          size="icon"
                          className="absolute top-2 right-2 h-6 w-6"
                          onClick={() => updateTheme({ backgroundImage: undefined, backgroundType: 'solid', backgroundLayout: undefined })}
                        >
                          <IconTrashCan className="h-3 w-3" />
                        </Button>
                      </div>
                    </div>
                    <div className="space-y-1">
                      <Label className="text-[10px] text-muted">IconLayoutDashboard</Label>
                      <Select
                        value={theme.backgroundLayout || 'wallpaper'}
                        onValueChange={(value: 'stack' | 'split' | 'wallpaper') => updateTheme({ backgroundLayout: value })}
                      >
                        <SelectTrigger className="h-8 text-xs">
                          <SelectValue />
                        </SelectTrigger>
                        <SelectContent>
                          <SelectItem value="stack">Stack</SelectItem>
                          <SelectItem value="split">Split</SelectItem>
                          <SelectItem value="wallpaper">Wallpaper</SelectItem>
                        </SelectContent>
                      </Select>
                    </div>
                  </>
                ) : (
                  <label className={cn(
                    "flex flex-col items-center justify-center w-full h-24 border-2 border-dashed border-border/40 rounded-lg transition-colors",
                    isUploading ? "opacity-50 cursor-wait" : "cursor-pointer hover:border-foreground/30"
                  )}>
                    {isUploading ? (
                      <>
                        <IconLoader className="w-6 h-6 text-muted mb-1 animate-spin" />
                        <p className="text-xs text-muted">Uploading...</p>
                      </>
                    ) : (
                      <>
                        <IconCloudUpload className="w-6 h-6 text-muted mb-1" />
                        <p className="text-xs text-muted">Click to upload</p>
                        <p className="text-[10px] text-muted">PNG, JPG up to 5MB</p>
                      </>
                    )}
                    <input 
                      type="file" 
                      className="hidden" 
                      accept="image/*"
                      disabled={isUploading}
                      onChange={async (e) => {
                        const file = e.target.files?.[0]
                        if (!file) return
                        
                        if (file.size > 5 * 1024 * 1024) {
                          toast.danger('Image must be less than 5MB')
                          return
                        }
                        
                        setIsUploading(true)
                        try {
                          const formData = new FormData()
                          formData.append('file', file)
                          formData.append('category', 'background')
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
                          updateTheme({ 
                            backgroundImage: data.url,
                            backgroundType: 'image'
                          })
                          toast.success('Background image uploaded')
                        } catch (error) {
                          console.error('Upload error:', error)
                          toast.danger(error instanceof Error ? error.message : 'Failed to upload image')
                        } finally {
                          setIsUploading(false)
                          e.target.value = ''
                        }
                      }}
                    />
                  </label>
                )}
              </div>
            </div>

            <Separator />

            {/* Form Options Section */}
            <div className="space-y-2.5">
              <h3 className="text-[11px] font-semibold text-muted uppercase tracking-wider">
                Form Options
              </h3>
              
              <div className="space-y-2">
                <div className="flex items-center justify-between py-1">
                  <div>
                    <Label className="text-xs">Progress Bar</Label>
                  </div>
                  <Switch
                    checked={form.settings.showProgressBar !== false}
                    onCheckedChange={(checked) => updateFormSettings({ showProgressBar: checked })}
                    className="scale-90"
                  />
                </div>
                
                <div className="flex items-center justify-between py-1">
                  <div>
                    <Label className="text-xs">Question Numbers</Label>
                  </div>
                  <Switch
                    checked={form.settings.showQuestionNumbers !== false}
                    onCheckedChange={(checked) => updateFormSettings({ showQuestionNumbers: checked })}
                    className="scale-90"
                  />
                </div>
                
                <div className="flex items-center justify-between py-1">
                  <div>
                    <Label className="text-xs">Animations</Label>
                  </div>
                  <Switch
                    checked={form.settings.enableAnimations !== false}
                    onCheckedChange={(checked) => updateFormSettings({ enableAnimations: checked })}
                    className="scale-90"
                  />
                </div>
              </div>
            </div>
          </TabsContent>

          {/* Preview Tab */}
          <TabsContent value="preview" className="p-4 pt-3 mt-0 space-y-4">
            {/* Full Theme Preview */}
            <div className="space-y-2">
              <h3 className="text-[11px] font-semibold text-muted uppercase tracking-wider">
                Theme Preview
              </h3>
              <div
                className="rounded-2xl border shadow-sm overflow-hidden"
                style={{
                  backgroundColor: theme.backgroundColor,
                  background: theme.backgroundType === 'image' && theme.backgroundImage
                    ? `url(${theme.backgroundImage})`
                    : theme.backgroundType === 'gradient' 
                      ? theme.backgroundGradient 
                      : theme.backgroundColor,
                  backgroundSize: 'cover',
                  backgroundPosition: 'center',
                }}
              >
                <div 
                  className="p-5 space-y-6"
                  style={{
                    fontFamily: theme.fontFamily,
                    textAlign: theme.questionAlignment || 'left',
                  }}
                >
                  {/* Question 1 */}
                  <div>
                    <p
                      className="text-sm font-medium mb-1.5"
                      style={{ color: theme.textColor }}
                    >
                      {form.settings.showQuestionNumbers !== false && '1. '}How satisfied are you?
                    </p>
                    <p
                      className="text-xs mb-3 opacity-60"
                      style={{ color: theme.textColor }}
                    >
                      Please rate your experience
                    </p>
                    <button
                      className="px-5 py-2 text-xs font-medium text-white transition-opacity hover:opacity-90"
                      style={{
                        backgroundColor: theme.primaryColor,
                        borderRadius: theme.buttonStyle === 'pill' ? '9999px' :
                          theme.buttonStyle === 'square' ? '4px' : '8px',
                      }}
                    >
                      Continue
                    </button>
                  </div>

                  {/* Question 2 - Rating */}
                  <div>
                    <p
                      className="text-sm font-medium mb-3"
                      style={{ color: theme.textColor }}
                    >
                      {form.settings.showQuestionNumbers !== false && '2. '}Rate our service
                    </p>
                    <div className={cn(
                      "flex gap-1.5",
                      theme.questionAlignment === 'center' && "justify-center",
                      theme.questionAlignment === 'right' && "justify-end"
                    )}>
                      {[1, 2, 3, 4, 5].map((num) => (
                        <button
                          key={num}
                          className="w-8 h-8 border-2 text-xs font-medium transition-colors"
                          style={{
                            borderColor: theme.primaryColor,
                            color: num === 4 ? 'white' : theme.primaryColor,
                            backgroundColor: num === 4 ? theme.primaryColor : 'transparent',
                            borderRadius: theme.buttonStyle === 'pill' ? '9999px' :
                              theme.buttonStyle === 'square' ? '4px' : '6px',
                          }}
                        >
                          {num}
                        </button>
                      ))}
                    </div>
                  </div>

                  {/* Question 3 - Input */}
                  <div>
                    <p
                      className="text-sm font-medium mb-3"
                      style={{ color: theme.textColor }}
                    >
                      {form.settings.showQuestionNumbers !== false && '3. '}What is your email?
                    </p>
                    <input
                      type="text"
                      placeholder="name@example.com"
                      className="w-full px-3 py-2 text-xs bg-transparent border-b-2 focus:outline-none"
                      style={{
                        borderColor: `${theme.textColor}30`,
                        color: theme.textColor,
                      }}
                      readOnly
                    />
                  </div>
                </div>
              </div>
            </div>
          </TabsContent>
        </ScrollArea>
      </Tabs>
    </aside>
  )
}
