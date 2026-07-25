import Link from 'next/link'
import { Button } from '@/components/ui/button'


export function SiteCTA() {
  return (
    <section className="relative z-10 pt-28 pb-0 -mb-44 px-4 sm:px-6 lg:px-8">

      <div className="max-w-7xl mx-auto text-center relative">
        <h2 className="text-4xl sm:text-5xl lg:text-6xl font-semibold tracking-tight leading-[1.08] max-w-3xl mx-auto">
          Turn your form ideas into reality today
        </h2>
        <p className="mt-5 text-base sm:text-lg text-muted">
          Start for free today. No credit card required.
        </p>
        <div className="mt-9 flex flex-col sm:flex-row items-center justify-center gap-3">
          <Link href="/signup">
            <Button className="h-9 rounded-xl px-4 text-[13px] bg-foreground text-background hover:bg-foreground/90">
              Get Started
            </Button>
          </Link>
          <Link href="/login">
            <Button
              variant="secondary"
              className="h-9 rounded-xl px-4 text-[13px] bg-surface border-border"
            >
              Log in
            </Button>
          </Link>
        </div>
      </div>
    </section>
  )
}
