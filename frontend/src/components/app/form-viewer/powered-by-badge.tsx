'use client'

import Link from 'next/link'
import Image from 'next/image'
import { motion } from 'framer-motion'
import { useState } from 'react'

interface PoweredByBadgeProps {
  theme?: {
    primaryColor?: string
    textColor?: string
  }
}

export function PoweredByBadge({ theme }: PoweredByBadgeProps) {
  const primaryColor = theme?.primaryColor || '#635BFF'
  const [hovered, setHovered] = useState(false)
  
  return (
    <motion.div
      initial={{ opacity: 0, y: 10 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ delay: 0.5 }}
      className="fixed bottom-6 left-6 z-50"
      onMouseEnter={() => setHovered(true)}
      onMouseLeave={() => setHovered(false)}
    >
      <Link
        href={hovered ? 'https://zevform.com/pricing' : 'https://zevform.com'}
        target="_blank"
        rel="noopener noreferrer"
        className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full border-2 text-sm font-medium transition-all hover:scale-105 hover:shadow-lg"
        style={{
          borderColor: hovered ? '#000' : primaryColor,
          color: hovered ? '#fff' : primaryColor,
          backgroundColor: hovered ? '#000' : `${primaryColor}08`,
        }}
      >
        {hovered ? (
          <span className="font-medium">Remove branding → Upgrade</span>
        ) : (
          <>
            <span className="opacity-80">Powered by</span>
            <Image src="/logo.svg" alt="Zevform" width={16} height={16} className="w-4 h-4" />
            <span className="font-bold">Zevform</span>
          </>
        )}
      </Link>
    </motion.div>
  )
}
