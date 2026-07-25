'use client'

import { FormEvent, useState } from 'react'
import { useRouter } from 'next/navigation'
import { IconArrowRight } from '@central-icons-react/round-outlined-radius-3-stroke-1.5'
import { Button, Card, TextArea } from '@heroui/react'

const suggestions = [
  {
    label: 'Customer feedback',
    prompt: 'Create a customer feedback form to measure satisfaction and collect suggestions for improvement.',
  },
  {
    label: 'Event registration',
    prompt: 'Create an event registration form with attendee details, session choices, and dietary requirements.',
  },
  {
    label: 'Lead qualification',
    prompt: 'Create a lead qualification form for potential customers, including company size, goals, and timeline.',
  },
]

export function FormPromptSection() {
  const [prompt, setPrompt] = useState('')
  const router = useRouter()

  const handleSubmit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault()
    const idea = prompt.trim()
    if (!idea) return

    router.push(`/signup?prompt=${encodeURIComponent(idea)}`)
  }

  return (
    <section className="bg-[#fafafa] px-4 py-24 sm:px-6 sm:py-32 lg:px-8 dark:bg-background">
      <div className="mx-auto max-w-3xl text-center">
        <h2 className="text-3xl font-semibold text-foreground sm:text-4xl md:text-5xl">
          What form do you want to create?
        </h2>

        <form onSubmit={handleSubmit} className="mt-10 text-left">
          <Card className="overflow-hidden rounded-2xl p-0 border border-border/60 bg-white shadow-none dark:bg-surface">
            <label htmlFor="form-idea" className="sr-only">Describe the form you want to create</label>
            <TextArea
              id="form-idea"
              value={prompt}
              onChange={(event) => setPrompt(event.target.value)}
              placeholder="Describe the form you need, who it is for, and what you want to learn..."
              className="h-32 w-full resize-none rounded-2xl rounded-b-none border-0 bg-white px-7 py-6 text-base leading-relaxed text-foreground shadow-none outline-none placeholder:text-muted/60 focus:ring-0 dark:bg-surface sm:text-lg"
            />

            <Card.Footer className="flex min-h-18 items-center justify-end gap-2 px-3 py-3">
              <Button
                type="submit"
                isIconOnly
                aria-label="Continue with this form idea"
                isDisabled={!prompt.trim()}
                className="h-10 w-10 shrink-0 rounded-xl border-none bg-foreground text-background shadow-none hover:bg-foreground/90"
              >
                <IconArrowRight className="h-5 w-5" />
              </Button>
            </Card.Footer>
          </Card>

          <div className="mt-4 flex flex-wrap items-center justify-center gap-2">
            {suggestions.map((suggestion) => (
              <Button
                key={suggestion.label}
                type="button"
                size="sm"
                onPress={() => setPrompt(suggestion.prompt)}
                className="min-h-10 shrink-0 rounded-xl border-none bg-[#f4f3f1] px-4 text-sm font-medium text-muted shadow-none transition-colors hover:bg-[#eceae7] hover:text-foreground dark:bg-[#242424] dark:hover:bg-[#2e2e2e]"
              >
                {suggestion.label}
              </Button>
            ))}
          </div>
        </form>
      </div>
    </section>
  )
}
