'use client'

import { useState } from 'react'
import Link from 'next/link'
import Image from 'next/image'
import { Button } from '@/components/ui/button'
import { IconCrossLarge, IconBulletList } from '@central-icons-react/round-outlined-radius-3-stroke-1.5'

export function SiteHeader() {
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false)

  return (
    <header className="fixed top-0 left-0 right-0 z-50">
      <div className="max-w-7xl mx-auto px-4">
        <div className="flex justify-between items-center h-13 bg-white dark:bg-surface border border-t-0 border-border/40 rounded-b-2xl px-4">
          <Link href="/" className="flex items-center">
            <Image src="/logo.svg" alt="Zevform" width={32} height={32} className="w-8 h-8" />
            <span className="font-semibold text-lg text-foreground">Zevform</span>
          </Link>

          <nav className="hidden md:flex items-center space-x-8">
            <Link href="/#features" className="text-[13px] text-foreground hover:opacity-70 transition-opacity">Features</Link>
            <Link href="/pricing" className="text-[13px] text-foreground hover:opacity-70 transition-opacity">Pricing</Link>
            <Link href="/docs" className="text-[13px] text-foreground hover:opacity-70 transition-opacity">Docs</Link>
            <Link href="/about" className="text-[13px] text-foreground hover:opacity-70 transition-opacity">About</Link>
            <Link href="/contact" className="text-[13px] text-foreground hover:opacity-70 transition-opacity">Contact</Link>
          </nav>

          <div className="hidden md:flex items-center space-x-2">
            <Link href="/login">
              <Button variant="secondary" className="text-[13px] h-9 rounded-xl px-4 border-border">Log in</Button>
            </Link>
            <Link href="/signup">
              <Button className="text-[13px] h-9 rounded-xl px-4 bg-foreground text-background hover:bg-foreground/90">Get Started</Button>
            </Link>
          </div>

          {/* Mobile menu button */}
          <button
            className="md:hidden p-2 rounded-lg hover:bg-default transition-colors"
            onClick={() => setMobileMenuOpen(!mobileMenuOpen)}
          >
            {mobileMenuOpen ? (
              <IconCrossLarge className="h-6 w-6 text-foreground" />
            ) : (
              <IconBulletList className="h-6 w-6 text-foreground" />
            )}
          </button>
        </div>
      </div>

      {/* Mobile menu */}
      {mobileMenuOpen && (
        <div className="md:hidden border-t border-border/40 bg-background">
          <div className="px-4 py-4 space-y-3">
            <Link href="/#features" className="block text-[13px] text-foreground" onClick={() => setMobileMenuOpen(false)}>Features</Link>
            <Link href="/pricing" className="block text-[13px] text-foreground" onClick={() => setMobileMenuOpen(false)}>Pricing</Link>
            <Link href="/docs" className="block text-[13px] text-foreground" onClick={() => setMobileMenuOpen(false)}>Docs</Link>
            <Link href="/about" className="block text-[13px] text-foreground" onClick={() => setMobileMenuOpen(false)}>About</Link>
            <Link href="/contact" className="block text-[13px] text-foreground" onClick={() => setMobileMenuOpen(false)}>Contact</Link>
            <div className="pt-3 border-t border-border/40 space-y-2">
              <Link href="/login" className="block" onClick={() => setMobileMenuOpen(false)}>
                <Button variant="outline" className="w-full justify-center text-[13px] h-9 rounded-xl border-border">Log in</Button>
              </Link>
              <Link href="/signup" className="block" onClick={() => setMobileMenuOpen(false)}>
                <Button className="w-full text-[13px] h-9 rounded-xl bg-foreground text-background hover:bg-foreground/90">Get Started</Button>
              </Link>
            </div>
          </div>
        </div>
      )}
    </header>
  )
}
