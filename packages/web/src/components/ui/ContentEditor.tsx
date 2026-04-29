import { useEffect, useRef, useState } from 'react'
import { clsx } from 'clsx'

import { useToastStore } from '@/stores/toastStore'
import { Spinner } from '@/components/ui/Spinner'
import type { Transformation, TransformationFormat, Tone } from '@/types'

interface ContentEditorProps {
  transformation: Transformation
  onSave?: (content: string) => Promise<void>
  onRegenerate?: () => Promise<void>
  disabled?: boolean
}

const FORMAT_LABELS: Record<TransformationFormat, string> = {
  LINKEDIN: 'LinkedIn',
  TWITTER: 'Twitter Thread',
  NEWSLETTER: 'Newsletter',
  CAROUSEL: 'Carousel',
  SUMMARY: 'Summary',
}

const TONE_LABELS: Record<Tone, string> = {
  PROFESSIONAL: 'Professional',
  CASUAL: 'Casual',
  TECHNICAL: 'Technical',
  STORYTELLING: 'Storytelling',
}

export function ContentEditor({
  transformation,
  onSave,
  onRegenerate,
  disabled = false,
}: ContentEditorProps) {
  const addToast = useToastStore((s) => s.add)
  const [localContent, setLocalContent] = useState(transformation.content ?? '')
  const [isCopying, setIsCopying] = useState(false)
  const [isRegenerating, setIsRegenerating] = useState(false)
  const debounceRef = useRef<ReturnType<typeof setTimeout> | null>(null)
  const isEditable =
    transformation.status === 'DONE' && !disabled && !isRegenerating

  useEffect(() => {
    setLocalContent(transformation.content ?? '')
  }, [transformation.content])

  function handleChange(value: string) {
    setLocalContent(value)
    if (debounceRef.current) clearTimeout(debounceRef.current)
    debounceRef.current = setTimeout(async () => {
      try {
        await onSave?.(value)
      } catch {
        addToast('Failed to save changes', 'error')
      }
    }, 1000)
  }

  async function handleCopy() {
    if (!localContent) return
    setIsCopying(true)
    try {
      await navigator.clipboard.writeText(localContent)
      addToast('Copied to clipboard', 'success')
    } catch {
      addToast('Failed to copy', 'error')
    } finally {
      setIsCopying(false)
    }
  }

  async function handleRegenerate() {
    if (!onRegenerate) return
    setIsRegenerating(true)
    try {
      await onRegenerate()
    } catch {
      addToast('Regeneration failed', 'error')
    } finally {
      setIsRegenerating(false)
    }
  }

  function handleDownload() {
    if (!localContent) return
    const blob = new Blob([localContent], { type: 'text/markdown' })
    const url = URL.createObjectURL(blob)
    const a = document.createElement('a')
    a.href = url
    a.download = `${transformation.format.toLowerCase()}-${transformation.id}.md`
    a.click()
    URL.revokeObjectURL(url)
  }

  const charCount = localContent.length

  return (
    <div className="card flex flex-col overflow-hidden">
      {/* Header */}
      <div className="flex items-center gap-2 px-4 py-3 border-b border-zinc-800 flex-wrap">
        <span className="badge-amber">{FORMAT_LABELS[transformation.format]}</span>
        <span className="badge-zinc">{TONE_LABELS[transformation.tone]}</span>
        {transformation.status === 'QUEUED' && (
          <span className="badge-zinc">Queued</span>
        )}
        {transformation.status === 'PROCESSING' && (
          <span className="badge-amber">Processing</span>
        )}
        {transformation.status === 'DONE' && (
          <span className="badge-green">Done</span>
        )}
        {transformation.status === 'FAILED' && (
          <span className="badge-red">Failed</span>
        )}
        {transformation.tokensUsed > 0 && (
          <span className="ml-auto text-xs text-zinc-500">
            {transformation.tokensUsed.toLocaleString()} tokens
          </span>
        )}
      </div>

      {/* Editor area */}
      <div className="relative flex-1">
        <textarea
          value={localContent}
          onChange={(e) => handleChange(e.target.value)}
          disabled={!isEditable}
          className={clsx(
            'input font-mono text-sm resize-none h-64 rounded-none border-0 border-b border-zinc-800',
            'focus:ring-0 focus:border-zinc-800',
            !isEditable && 'opacity-60 cursor-default',
          )}
          placeholder={
            transformation.status === 'QUEUED'
              ? 'Waiting in queue…'
              : transformation.status === 'PROCESSING'
                ? 'Generating content…'
                : transformation.status === 'FAILED'
                  ? 'Generation failed.'
                  : 'No content yet.'
          }
        />

        {/* Processing overlay */}
        {transformation.status === 'PROCESSING' && (
          <div className="absolute inset-0 flex flex-col items-center justify-center gap-2 bg-zinc-900/80 backdrop-blur-sm">
            <Spinner size="lg" />
            <span className="text-amber-400 text-sm font-medium">Generating…</span>
          </div>
        )}

        {/* Failed overlay */}
        {transformation.status === 'FAILED' && (
          <div className="absolute inset-0 flex flex-col items-center justify-center gap-2 bg-red-950/30">
            <span className="text-red-400 text-2xl">✕</span>
            <span className="text-red-400 text-sm font-medium">Generation failed</span>
            <span className="text-red-400/60 text-xs">
              Click Regenerate to try again
            </span>
          </div>
        )}
      </div>

      {/* Footer */}
      <div className="flex items-center gap-2 px-4 py-3">
        <span className="text-xs text-zinc-600 mr-auto">{charCount} chars</span>

        <button
          type="button"
          onClick={handleCopy}
          disabled={!localContent || isCopying}
          className="btn-ghost text-xs"
        >
          {isCopying ? <Spinner size="sm" /> : null}
          Copy
        </button>

        <button
          type="button"
          onClick={handleRegenerate}
          disabled={isRegenerating || disabled}
          className="btn-secondary text-xs"
        >
          {isRegenerating ? <Spinner size="sm" /> : <span>↺</span>}
          Regenerate
        </button>

        <button
          type="button"
          onClick={handleDownload}
          disabled={!localContent}
          className="btn-ghost text-xs"
        >
          <span>↓</span> .md
        </button>
      </div>
    </div>
  )
}
