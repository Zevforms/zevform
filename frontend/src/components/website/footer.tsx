'use client'

import Link from 'next/link'
import Image from 'next/image'
import { IconLinkedin } from '@central-icons-react/round-outlined-radius-3-stroke-1.5'

function IconX({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 24 24" fill="currentColor" className={className}>
      <path d="M18.244 2.25h3.308l-7.227 8.26 8.502 11.24H16.17l-5.214-6.817L4.99 21.75H1.68l7.73-8.835L1.254 2.25H8.08l4.713 6.231zm-1.161 17.52h1.833L7.084 4.126H5.117z" />
    </svg>
  )
}

const COLUMNS: { title: string; links: { label: string; href: string; external?: boolean }[] }[] = [
  {
    title: 'Use cases',
    links: [
      { label: 'Surveys', href: '/surveys' },
      { label: 'Lead capture', href: '/templates' },
      { label: 'Registrations', href: '/templates' },
      { label: 'Feedback', href: '/templates' },
      { label: 'Quizzes', href: '/templates' },
    ],
  },
  {
    title: 'Product',
    links: [
      { label: 'Features', href: '/#features' },
      { label: 'Templates', href: '/templates' },
      { label: 'Integrations', href: '/#integrations' },
      { label: 'Pricing', href: '/pricing' },
    ],
  },
  {
    title: 'Resources',
    links: [
      { label: 'Docs', href: '/docs' },
      { label: 'API', href: '/api' },
      { label: 'GitHub', href: 'https://github.com/Zevforms/zevform', external: true },
      { label: 'Self-hosting', href: 'https://github.com/Zevforms/zevform/blob/main/SELF_HOSTING.md', external: true },
      { label: 'FAQ', href: '/#faq' },
      { label: 'Updates', href: 'https://x.com/zevforms', external: true },
    ],
  },
  {
    title: 'Company',
    links: [
      { label: 'About', href: '/about' },
      { label: 'Contact us', href: '/contact' },
      { label: 'Enterprise', href: '/enterprise' },
    ],
  },
  {
    title: 'Legal',
    links: [
      { label: 'Privacy policy', href: '/privacy' },
      { label: 'Terms of service', href: '/terms' },
    ],
  },
]

export function Footer() {
  return (
    <footer className="relative pb-6">
      {/* Background artwork — full image, never cropped; card overlaps its lower half */}
      <div aria-hidden data-footer-background className="pointer-events-none select-none relative">
        <Image
          src="/images/footer.jpg"
          alt=""
          width={5000}
          height={3542}
          sizes="100vw"
          className="w-full h-auto block"
        />
        {/* Fade from page background into the artwork */}
        <div className="absolute inset-x-0 top-0 h-56 bg-gradient-to-b from-[#fafafa] dark:from-background to-transparent" />
      </div>

      <div className="relative px-4 sm:px-6 lg:px-8 -mt-[45%] sm:-mt-[40%] lg:-mt-[34%]">
        <div className="max-w-7xl mx-auto bg-surface rounded-3xl px-8 sm:px-12 py-12 shadow-none border border-border/40">
        {/* Link columns */}
        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-x-8 gap-y-10">
          {COLUMNS.map((col) => (
            <div key={col.title}>
              <h4 className="text-[11px] font-semibold uppercase tracking-widest text-foreground mb-4">
                {col.title}
              </h4>
              <ul className="space-y-2.5">
                {col.links.map((link) =>
                  link.external ? (
                    <li key={link.label}>
                      <a
                        href={link.href}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="text-[13px] text-muted hover:text-foreground transition-colors"
                      >
                        {link.label}
                      </a>
                    </li>
                  ) : (
                    <li key={link.label}>
                      <Link
                        href={link.href}
                        className="text-[13px] text-muted hover:text-foreground transition-colors"
                      >
                        {link.label}
                      </Link>
                    </li>
                  )
                )}
              </ul>
            </div>
          ))}
        </div>

        {/* Bottom bar */}
        <div className="border-t border-border/60 mt-12 pt-8 flex flex-col sm:flex-row items-center justify-between gap-6">
          <Link href="/" className="flex items-center space-x-2">
            <Image src="/logo.svg" alt="Zevform" width={32} height={32} className="w-8 h-8" />
            <span className="font-semibold text-lg text-foreground">Zevform</span>
          </Link>

          <div className="text-center">
            <p className="text-[13px] font-medium text-foreground">The AI-first form builder</p>
            <p className="text-[12px] text-muted">© {new Date().getFullYear()} Zevform. All rights reserved.</p>
          </div>

          <div className="flex items-center gap-2">
            <a
              href="https://x.com/zevform"
              target="_blank"
              rel="noopener noreferrer"
              aria-label="Follow us on X (Twitter)"
              className="flex h-9 w-9 items-center justify-center rounded-lg bg-default text-foreground hover:bg-default-hover transition-colors"
            >
              <IconX className="h-4 w-4" />
            </a>
            <a
              href="https://www.linkedin.com/company/zevform/"
              target="_blank"
              rel="noopener noreferrer"
              aria-label="Follow us on LinkedIn"
              className="flex h-9 w-9 items-center justify-center rounded-lg bg-default text-foreground hover:bg-default-hover transition-colors"
            >
              <IconLinkedin className="h-4 w-4" />
            </a>
          </div>
        </div>
        </div>
      </div>
    </footer>
  )
}
