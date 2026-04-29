import { useEffect, useState } from 'react'
import { clsx } from 'clsx'

import type { SourceType } from '@/types'

interface URLInputProps {
  value: string
  onChange: (value: string) => void
  onTypeDetected?: (type: SourceType) => void
  disabled?: boolean
  className?: string
}

interface DetectedType {
  type: SourceType
  label: string
  icon: string
  badgeClass: string
}

function detectType(url: string): DetectedType | null {
  if (!url.startsWith('http://') && !url.startsWith('https://')) return null

  try {
    const parsed = new URL(url)
    const hostname = parsed.hostname.replace('www.', '')

    if (hostname === 'youtube.com' || hostname === 'youtu.be') {
      return {
        type: 'YOUTUBE',
        label: 'YouTube video',
        icon: '▶',
        badgeClass: 'badge-amber',
      }
    }

    if (hostname === 'twitter.com' || hostname === 'x.com') {
      return {
        type: 'TWITTER',
        label: 'Twitter thread',
        icon: '𝕏',
        badgeClass: 'badge-zinc',
      }
    }

    return {
      type: 'ARTICLE',
      label: 'Article/Blog',
      icon: '📄',
      badgeClass: 'badge bg-blue-500/10 text-blue-400 border border-blue-500/20',
    }
  } catch {
    return null
  }
}

export function URLInput({
  value,
  onChange,
  onTypeDetected,
  disabled = false,
  className,
}: URLInputProps) {
  const [detected, setDetected] = useState<DetectedType | null>(null)

  useEffect(() => {
    const result = detectType(value)
    setDetected(result)
    if (result) {
      onTypeDetected?.(result.type)
    }
  }, [value, onTypeDetected])

  return (
    <div className={clsx('relative', className)}>
      {detected && (
        <div className="pointer-events-none absolute inset-y-0 left-3 flex items-center">
          <span className="text-sm text-zinc-400">{detected.icon}</span>
        </div>
      )}
      <input
        type="url"
        value={value}
        onChange={(e) => onChange(e.target.value)}
        disabled={disabled}
        placeholder="Paste a YouTube, article, or Twitter URL…"
        className={clsx(
          'input',
          detected && 'pl-8 pr-36',
        )}
      />
      {detected && (
        <div className="pointer-events-none absolute inset-y-0 right-3 flex items-center">
          <span className={detected.badgeClass}>{detected.label}</span>
        </div>
      )}
    </div>
  )
}
