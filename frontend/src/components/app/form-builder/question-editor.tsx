'use client'

import { useState } from 'react'
import { useFormBuilder } from '@/store/form-builder'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Textarea } from '@/components/ui/textarea'
import { Switch } from '@/components/ui/switch'
import { Separator } from '@/components/ui/separator'
import { ScrollArea } from '@/components/ui/scroll-area'
import { Badge } from '@/components/ui/badge'
import { IconCrossLarge, IconPlusLarge, IconTrashCan, IconChevronGrabberVertical, IconBranch } from '@central-icons-react/round-outlined-radius-3-stroke-1.5'
import { nanoid } from 'nanoid'
import { LogicEditor } from './logic-editor'

export function QuestionEditor() {
  const { form, selectedQuestionId, selectQuestion, updateQuestion } = useFormBuilder()
  const [showLogicEditor, setShowLogicEditor] = useState(false)
  const question = form.questions.find((q) => q.id === selectedQuestionId)

  if (!question) return null

  const handleAddOption = () => {
    const options = question.properties.options || []
    updateQuestion(question.id, {
      properties: {
        ...question.properties,
        options: [
          ...options,
          { id: nanoid(), label: `Option ${options.length + 1}`, value: `option_${options.length + 1}` },
        ],
      },
    })
  }

  const handleUpdateOption = (optionId: string, label: string) => {
    const options = question.properties.options || []
    updateQuestion(question.id, {
      properties: {
        ...question.properties,
        options: options.map((opt) =>
          opt.id === optionId ? { ...opt, label, value: label.toLowerCase().replace(/\s+/g, '_') } : opt
        ),
      },
    })
  }

  const handleDeleteOption = (optionId: string) => {
    const options = question.properties.options || []
    updateQuestion(question.id, {
      properties: {
        ...question.properties,
        options: options.filter((opt) => opt.id !== optionId),
      },
    })
  }

  const hasOptions = ['multiple_choice', 'checkbox', 'dropdown', 'picture_choice'].includes(question.type)
  const hasRatingSettings = ['rating', 'scale'].includes(question.type)

  return (
    <aside className="w-80 bg-background border-l border-border flex flex-col">
      <div className="p-4 border-b border-border flex items-center justify-between">
        <h2 className="font-semibold text-sm text-foreground">
          Edit Question
        </h2>
        <Button variant="ghost" size="icon" onClick={() => selectQuestion(null)}>
          <IconCrossLarge className="h-4 w-4" />
        </Button>
      </div>

      <ScrollArea className="flex-1 p-4">
        <div className="space-y-6">
          {/* Question Title */}
          <div className="space-y-2">
            <Label htmlFor="title">Question</Label>
            <Textarea
              id="title"
              value={question.title}
              onChange={(e) => updateQuestion(question.id, { title: e.target.value })}
              placeholder="Your question here..."
              rows={2}
            />
          </div>

          {/* Description */}
          <div className="space-y-2">
            <Label htmlFor="description">Description (optional)</Label>
            <Textarea
              id="description"
              value={question.description || ''}
              onChange={(e) => updateQuestion(question.id, { description: e.target.value })}
              placeholder="Add a description..."
              rows={2}
            />
          </div>

          <Separator />

          {/* Options for choice questions */}
          {hasOptions && (
            <div className="space-y-3">
              <Label>Options</Label>
              <div className="space-y-2">
                {question.properties.options?.map((option) => (
                  <div key={option.id} className="flex items-center gap-2">
                    <IconChevronGrabberVertical className="h-4 w-4 text-muted cursor-grab" />
                    <Input
                      value={option.label}
                      onChange={(e) => handleUpdateOption(option.id, e.target.value)}
                      className="flex-1"
                    />
                    <Button
                      variant="ghost"
                      size="icon"
                      className="h-8 w-8"
                      onClick={() => handleDeleteOption(option.id)}
                    >
                      <IconTrashCan className="h-4 w-4" />
                    </Button>
                  </div>
                ))}
              </div>
              <Button variant="outline" size="sm" onClick={handleAddOption} className="w-full">
                <IconPlusLarge className="h-4 w-4 mr-2" />
                Add option
              </Button>

              {question.type === 'checkbox' && (
                <div className="flex items-center justify-between mt-4">
                  <Label htmlFor="allowMultiple">Allow multiple selections</Label>
                  <Switch
                    id="allowMultiple"
                    checked={question.properties.allowMultiple ?? true}
                    onCheckedChange={(checked) =>
                      updateQuestion(question.id, {
                        properties: { ...question.properties, allowMultiple: checked },
                      })
                    }
                  />
                </div>
              )}
            </div>
          )}

          {/* Rating settings */}
          {hasRatingSettings && (
            <div className="space-y-4">
              <div className="space-y-2">
                <Label htmlFor="maxRating">
                  {question.type === 'rating' ? 'Stars' : 'Maximum value'}
                </Label>
                <Input
                  id="maxRating"
                  type="number"
                  min={2}
                  max={10}
                  value={question.properties.max || 5}
                  onChange={(e) =>
                    updateQuestion(question.id, {
                      properties: { ...question.properties, max: parseInt(e.target.value) },
                    })
                  }
                />
              </div>
              {question.type === 'scale' && (
                <div className="space-y-2">
                  <Label htmlFor="minValue">Minimum value</Label>
                  <Input
                    id="minValue"
                    type="number"
                    min={0}
                    max={1}
                    value={question.properties.min || 1}
                    onChange={(e) =>
                      updateQuestion(question.id, {
                        properties: { ...question.properties, min: parseInt(e.target.value) },
                      })
                    }
                  />
                </div>
              )}
            </div>
          )}

          {/* Placeholder for text inputs */}
          {['short_text', 'long_text', 'email', 'number', 'phone', 'url', 'code_input', 'password'].includes(question.type) && (
            <div className="space-y-2">
              <Label htmlFor="placeholder">Placeholder</Label>
              <Input
                id="placeholder"
                value={question.properties.placeholder || ''}
                onChange={(e) =>
                  updateQuestion(question.id, {
                    properties: { ...question.properties, placeholder: e.target.value },
                  })
                }
                placeholder="IconText1 your placeholder..."
              />
            </div>
          )}

          {/* Button text for welcome/thank you */}
          {question.type === 'welcome' && (
            <div className="space-y-2">
              <Label htmlFor="buttonText">Button Text</Label>
              <Input
                id="buttonText"
                value={question.properties.buttonText || 'Start'}
                onChange={(e) =>
                  updateQuestion(question.id, {
                    properties: { ...question.properties, buttonText: e.target.value },
                  })
                }
              />
            </div>
          )}

          {/* File upload settings */}
          {question.type === 'file_upload' && (
            <div className="space-y-4">
              <div className="space-y-2">
                <Label htmlFor="maxFiles">Maximum files</Label>
                <Input
                  id="maxFiles"
                  type="number"
                  min={1}
                  max={20}
                  value={question.properties.maxFiles || 5}
                  onChange={(e) =>
                    updateQuestion(question.id, {
                      properties: { ...question.properties, maxFiles: parseInt(e.target.value) },
                    })
                  }
                />
              </div>
              <div className="space-y-2">
                <Label htmlFor="maxFileSize">Max file size (MB)</Label>
                <Input
                  id="maxFileSize"
                  type="number"
                  min={1}
                  max={50}
                  value={question.properties.maxFileSize || 10}
                  onChange={(e) =>
                    updateQuestion(question.id, {
                      properties: { ...question.properties, maxFileSize: parseInt(e.target.value) },
                    })
                  }
                />
              </div>
              <div className="space-y-2">
                <Label>Accepted file types</Label>
                <div className="grid grid-cols-2 gap-2">
                  {[
                    { value: '*', label: 'All files' },
                    { value: 'image/*', label: 'Images' },
                    { value: 'application/pdf', label: 'PDF' },
                    { value: '.doc,.docx', label: 'Word' },
                    { value: '.xls,.xlsx', label: 'Excel' },
                  ].map((type) => {
                    const currentTypes = question.properties.acceptedFileTypes || ['*']
                    const isSelected = currentTypes.includes(type.value) || 
                      (type.value === '*' && currentTypes.includes('*'))
                    return (
                      <Button
                        key={type.value}
                        variant={isSelected ? 'default' : 'outline'}
                        size="sm"
                        className="text-xs"
                        onClick={() => {
                          let newTypes: string[]
                          if (type.value === '*') {
                            newTypes = ['*']
                          } else if (isSelected) {
                            newTypes = currentTypes.filter((t) => t !== type.value)
                            if (newTypes.length === 0) newTypes = ['*']
                          } else {
                            newTypes = currentTypes.filter((t) => t !== '*')
                            newTypes.push(type.value)
                          }
                          updateQuestion(question.id, {
                            properties: { ...question.properties, acceptedFileTypes: newTypes },
                          })
                        }}
                      >
                        {type.label}
                      </Button>
                    )
                  })}
                </div>
              </div>
            </div>
          )}

          {/* Picture choice image options */}
          {question.type === 'picture_choice' && (
            <div className="space-y-3">
              <Label>Image Options</Label>
              <div className="space-y-2">
                {question.properties.imageOptions?.map((option) => (
                  <div key={option.id} className="space-y-1.5 p-2 border border-border rounded-lg">
                    <Input
                      value={option.label}
                      onChange={(e) => {
                        const imageOptions = question.properties.imageOptions || []
                        updateQuestion(question.id, {
                          properties: {
                            ...question.properties,
                            imageOptions: imageOptions.map((opt) =>
                              opt.id === option.id ? { ...opt, label: e.target.value, value: e.target.value.toLowerCase().replace(/\s+/g, '_') } : opt
                            ),
                          },
                        })
                      }}
                      placeholder="Label"
                    />
                    <Input
                      value={option.imageUrl}
                      onChange={(e) => {
                        const imageOptions = question.properties.imageOptions || []
                        updateQuestion(question.id, {
                          properties: {
                            ...question.properties,
                            imageOptions: imageOptions.map((opt) =>
                              opt.id === option.id ? { ...opt, imageUrl: e.target.value } : opt
                            ),
                          },
                        })
                      }}
                      placeholder="Image URL"
                    />
                    <Button
                      variant="ghost"
                      size="sm"
                      className="w-full text-xs text-muted"
                      onClick={() => {
                        updateQuestion(question.id, {
                          properties: {
                            ...question.properties,
                            imageOptions: (question.properties.imageOptions || []).filter((opt) => opt.id !== option.id),
                          },
                        })
                      }}
                    >
                      <IconTrashCan className="h-3 w-3 mr-1" /> Remove
                    </Button>
                  </div>
                ))}
              </div>
              <Button
                variant="outline"
                size="sm"
                onClick={() => {
                  const opts = question.properties.imageOptions || []
                  updateQuestion(question.id, {
                    properties: {
                      ...question.properties,
                      imageOptions: [...opts, { id: nanoid(), label: `Option ${opts.length + 1}`, value: `option_${opts.length + 1}`, imageUrl: '' }],
                    },
                  })
                }}
                className="w-full"
              >
                <IconPlusLarge className="h-4 w-4 mr-2" />
                Add option
              </Button>
            </div>
          )}

          {/* Color picker settings */}
          {question.type === 'color_picker' && (
            <div className="space-y-4">
              <div className="space-y-2">
                <Label htmlFor="defaultColor">Default Color</Label>
                <Input
                  id="defaultColor"
                  type="color"
                  value={question.properties.defaultColor || '#000000'}
                  onChange={(e) =>
                    updateQuestion(question.id, {
                      properties: { ...question.properties, defaultColor: e.target.value },
                    })
                  }
                  className="h-10 w-20"
                />
              </div>
            </div>
          )}

          {/* Time settings */}
          {question.type === 'time' && (
            <div className="space-y-2">
              <Label>Time Format</Label>
              <div className="flex gap-2">
                {(['12h', '24h'] as const).map((fmt) => (
                  <Button
                    key={fmt}
                    variant={question.properties.timeFormat === fmt ? 'default' : 'outline'}
                    size="sm"
                    onClick={() =>
                      updateQuestion(question.id, {
                        properties: { ...question.properties, timeFormat: fmt },
                      })
                    }
                  >
                    {fmt}
                  </Button>
                ))}
              </div>
            </div>
          )}

          {/* Opinion scale settings */}
          {question.type === 'opinion_scale' && (
            <div className="space-y-4">
              <Label>Emoji Labels</Label>
              <div className="space-y-2">
                {(question.properties.emojis || ['😡', '😟', '😐', '🙂', '😍']).map((emoji, i) => (
                  <div key={i} className="flex items-center gap-2">
                    <span className="text-lg w-8 text-center">{emoji}</span>
                    <Input
                      value={question.properties.emojiLabels?.[i] || ''}
                      onChange={(e) => {
                        const labels = [...(question.properties.emojiLabels || ['', '', '', '', ''])]
                        labels[i] = e.target.value
                        updateQuestion(question.id, {
                          properties: { ...question.properties, emojiLabels: labels },
                        })
                      }}
                      placeholder="Label"
                      className="flex-1"
                    />
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* Legal/Consent settings */}
          {question.type === 'legal' && (
            <div className="space-y-4">
              <div className="space-y-2">
                <Label htmlFor="consentText">Consent Text</Label>
                <Textarea
                  id="consentText"
                  value={question.properties.consentText || ''}
                  onChange={(e) =>
                    updateQuestion(question.id, {
                      properties: { ...question.properties, consentText: e.target.value },
                    })
                  }
                  placeholder="The legal text respondents must agree to..."
                  rows={3}
                />
              </div>
              <div className="space-y-2">
                <Label htmlFor="checkboxLabel">Checkbox Label</Label>
                <Input
                  id="checkboxLabel"
                  value={question.properties.checkboxLabel || 'I agree'}
                  onChange={(e) =>
                    updateQuestion(question.id, {
                      properties: { ...question.properties, checkboxLabel: e.target.value },
                    })
                  }
                />
              </div>
            </div>
          )}

          {/* Statement button text */}
          {question.type === 'statement' && (
            <div className="space-y-2">
              <Label htmlFor="buttonText">Button Text</Label>
              <Input
                id="buttonText"
                value={question.properties.buttonText || 'Continue'}
                onChange={(e) =>
                  updateQuestion(question.id, {
                    properties: { ...question.properties, buttonText: e.target.value },
                  })
                }
              />
            </div>
          )}

          {/* Video settings */}
          {question.type === 'video' && (
            <div className="space-y-4">
              <div className="space-y-2">
                <Label>Video Provider</Label>
                <div className="flex gap-2">
                  {(['youtube', 'vimeo', 'url'] as const).map((p) => (
                    <Button
                      key={p}
                      variant={question.properties.videoProvider === p ? 'default' : 'outline'}
                      size="sm"
                      className="text-xs capitalize"
                      onClick={() =>
                        updateQuestion(question.id, {
                          properties: { ...question.properties, videoProvider: p },
                        })
                      }
                    >
                      {p === 'url' ? 'Direct URL' : p}
                    </Button>
                  ))}
                </div>
              </div>
              <div className="space-y-2">
                <Label htmlFor="videoUrl">Video URL</Label>
                <Input
                  id="videoUrl"
                  value={question.properties.videoUrl || ''}
                  onChange={(e) =>
                    updateQuestion(question.id, {
                      properties: { ...question.properties, videoUrl: e.target.value },
                    })
                  }
                  placeholder={question.properties.videoProvider === 'youtube' ? 'https://youtube.com/watch?v=...' : question.properties.videoProvider === 'vimeo' ? 'https://vimeo.com/...' : 'https://...'}
                />
              </div>
              <div className="flex items-center justify-between">
                <Label htmlFor="autoplay">Autoplay</Label>
                <Switch
                  id="autoplay"
                  checked={question.properties.autoplay ?? false}
                  onCheckedChange={(checked) =>
                    updateQuestion(question.id, {
                      properties: { ...question.properties, autoplay: checked },
                    })
                  }
                />
              </div>
            </div>
          )}

          {/* Code input settings */}
          {question.type === 'code_input' && (
            <div className="space-y-4">
              <div className="space-y-2">
                <Label htmlFor="language">Language</Label>
                <Input
                  id="language"
                  value={question.properties.language || 'javascript'}
                  onChange={(e) =>
                    updateQuestion(question.id, {
                      properties: { ...question.properties, language: e.target.value },
                    })
                  }
                  placeholder="javascript"
                />
              </div>
              <div className="space-y-2">
                <Label>Theme</Label>
                <div className="flex gap-2">
                  {(['light', 'dark'] as const).map((t) => (
                    <Button
                      key={t}
                      variant={question.properties.codeTheme === t ? 'default' : 'outline'}
                      size="sm"
                      className="capitalize"
                      onClick={() =>
                        updateQuestion(question.id, {
                          properties: { ...question.properties, codeTheme: t },
                        })
                      }
                    >
                      {t}
                    </Button>
                  ))}
                </div>
              </div>
            </div>
          )}

          {/* Password settings */}
          {question.type === 'password' && (
            <div className="space-y-4">
              <div className="space-y-2">
                <Label htmlFor="minPasswordLength">Min Password Length</Label>
                <Input
                  id="minPasswordLength"
                  type="number"
                  min={4}
                  max={32}
                  value={question.properties.minPasswordLength || 8}
                  onChange={(e) =>
                    updateQuestion(question.id, {
                      properties: { ...question.properties, minPasswordLength: parseInt(e.target.value) },
                    })
                  }
                />
              </div>
              <div className="flex items-center justify-between">
                <Label htmlFor="showStrengthMeter">Strength Meter</Label>
                <Switch
                  id="showStrengthMeter"
                  checked={question.properties.showStrengthMeter ?? true}
                  onCheckedChange={(checked) =>
                    updateQuestion(question.id, {
                      properties: { ...question.properties, showStrengthMeter: checked },
                    })
                  }
                />
              </div>
            </div>
          )}

          {/* Redirect settings */}
          {question.type === 'redirect' && (
            <div className="space-y-4">
              <div className="space-y-2">
                <Label htmlFor="redirectUrl">Redirect URL</Label>
                <Input
                  id="redirectUrl"
                  value={question.properties.redirectUrl || ''}
                  onChange={(e) =>
                    updateQuestion(question.id, {
                      properties: { ...question.properties, redirectUrl: e.target.value },
                    })
                  }
                  placeholder="https://example.com"
                />
              </div>
              <div className="space-y-2">
                <Label htmlFor="redirectDelay">Delay (seconds)</Label>
                <Input
                  id="redirectDelay"
                  type="number"
                  min={0}
                  max={30}
                  value={question.properties.redirectDelay || 3}
                  onChange={(e) =>
                    updateQuestion(question.id, {
                      properties: { ...question.properties, redirectDelay: parseInt(e.target.value) },
                    })
                  }
                />
              </div>
            </div>
          )}

          <Separator />

          {/* Logic/Branching */}
          {!['welcome', 'thank_you', 'statement', 'video', 'redirect'].includes(question.type) && (
            <div className="space-y-3">
              <div className="flex items-center justify-between">
                <div>
                  <Label className="flex items-center gap-2">
                    <IconBranch className="h-4 w-4" />
                    Logic
                  </Label>
                  <p className="text-xs text-muted mt-1">
                    Show/hide based on answers
                  </p>
                </div>
                {question.logic && (
                  <Badge variant="secondary" className="text-xs">
                    {question.logic.conditions.length} condition{question.logic.conditions.length !== 1 ? 's' : ''}
                  </Badge>
                )}
              </div>
              <Button 
                variant="outline" 
                className="w-full" 
                onClick={() => setShowLogicEditor(true)}
              >
                <IconBranch className="h-4 w-4 mr-2" />
                {question.logic ? 'Edit Logic' : 'Add Logic'}
              </Button>
            </div>
          )}

          <Separator />

          {/* Required toggle */}
          {!['welcome', 'thank_you', 'statement', 'video', 'redirect'].includes(question.type) && (
            <div className="flex items-center justify-between">
              <div>
                <Label htmlFor="required">Required</Label>
                <p className="text-xs text-muted">
                  Respondents must answer this question
                </p>
              </div>
              <Switch
                id="required"
                checked={question.required}
                onCheckedChange={(checked) =>
                  updateQuestion(question.id, { required: checked })
                }
              />
            </div>
          )}
        </div>
      </ScrollArea>
      
      {/* Logic Editor Sheet */}
      <LogicEditor 
        question={question}
        open={showLogicEditor}
        onClose={() => setShowLogicEditor(false)}
      />
    </aside>
  )
}
