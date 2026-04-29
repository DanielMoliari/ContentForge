import { useCallback, useEffect, useState } from 'react'
import { useParams } from 'react-router-dom'

import api from '@/lib/api'
import type { Source, Transformation, TransformationFormat, TransformationStatus } from '@/types'
import { Badge } from '@/components/ui/Badge'
import { Tabs } from '@/components/ui/Tabs'
import { Spinner } from '@/components/ui/Spinner'
import { useToastStore } from '@/stores/toastStore'

const FORMAT_ICONS: Record<TransformationFormat, string> = {
  LINKEDIN: 'in',
  TWITTER: '𝕏',
  NEWSLETTER: '✉',
  CAROUSEL: '⧉',
  SUMMARY: '≡',
}

const statusVariant: Record<
  TransformationStatus,
  'amber' | 'green' | 'zinc' | 'red'
> = {
  QUEUED: 'zinc',
  PROCESSING: 'amber',
  DONE: 'green',
  FAILED: 'red',
}

function wordCount(text: string): number {
  return text.trim().split(/\s+/).filter(Boolean).length
}

function SkeletonResults() {
  return (
    <div className="grid grid-cols-5 gap-6">
      <div className="col-span-2 space-y-3">
        <div className="skeleton h-40 rounded-xl" />
      </div>
      <div className="col-span-3 space-y-3">
        <div className="skeleton h-10 rounded-xl" />
        <div className="skeleton h-48 rounded-xl" />
      </div>
    </div>
  )
}

export function ResultsPage() {
  const { id } = useParams<{ id: string }>()
  const addToast = useToastStore((s) => s.add)
  const [source, setSource] = useState<Source | null>(null)
  const [isLoading, setIsLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [activeFormat, setActiveFormat] = useState<TransformationFormat | null>(
    null,
  )
  const [editedContent, setEditedContent] = useState<
    Partial<Record<TransformationFormat, string>>
  >({})
  const [regenerating, setRegenerating] = useState<TransformationFormat | null>(
    null,
  )

  const fetchSource = useCallback(async () => {
    if (!id) return
    try {
      const response = await api.get<Source>(`/sources/${id}`)
      setSource(response.data)
      if (!activeFormat && response.data.transformations?.length) {
        setActiveFormat(response.data.transformations[0]?.format ?? null)
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to load results')
    } finally {
      setIsLoading(false)
    }
  }, [id, activeFormat])

  useEffect(() => {
    void fetchSource()
  }, [fetchSource])

  const activeTransformation: Transformation | undefined =
    source?.transformations?.find((t) => t.format === activeFormat)

  const displayContent =
    activeFormat !== null && activeFormat in editedContent
      ? editedContent[activeFormat]
      : activeTransformation?.content ?? ''

  async function handleCopy() {
    if (!displayContent) return
    try {
      await navigator.clipboard.writeText(displayContent)
      addToast('Copied to clipboard', 'success')
    } catch {
      addToast('Failed to copy', 'error')
    }
  }

  function handleDownload() {
    if (!displayContent || !activeFormat) return
    const blob = new Blob([displayContent], { type: 'text/markdown' })
    const url = URL.createObjectURL(blob)
    const a = document.createElement('a')
    a.href = url
    a.download = `${activeFormat.toLowerCase()}.md`
    a.click()
    URL.revokeObjectURL(url)
  }

  async function handleRegenerate() {
    if (!activeFormat || !source) return
    setRegenerating(activeFormat)
    try {
      const response = await api.post<Transformation>(
        `/sources/${source.id}/transformations/${activeFormat}/regenerate`,
      )
      setSource((prev) => {
        if (!prev) return prev
        return {
          ...prev,
          transformations: (prev.transformations ?? []).map((t) =>
            t.format === activeFormat ? response.data : t,
          ),
        }
      })
      setEditedContent((prev) => {
        const next = { ...prev }
        delete next[activeFormat]
        return next
      })
      addToast('Content regenerated', 'success')
    } catch (err) {
      addToast(
        err instanceof Error ? err.message : 'Regeneration failed',
        'error',
      )
    } finally {
      setRegenerating(null)
    }
  }

  if (isLoading) {
    return (
      <div className="space-y-6">
        <div className="skeleton h-8 w-48 rounded-lg" />
        <SkeletonResults />
      </div>
    )
  }

  if (error || !source) {
    return (
      <div className="card p-6 border-red-500/20 bg-red-500/5">
        <p className="text-red-400 text-sm">{error ?? 'Source not found'}</p>
      </div>
    )
  }

  const transformations = source.transformations ?? []
  const tabs = transformations.map((t) => ({
    label: t.format,
    value: t.format,
    icon: <span className="text-xs font-bold">{FORMAT_ICONS[t.format]}</span>,
  }))

  const sourceExcerpt =
    source.rawContent?.slice(0, 300) ??
    source.url ??
    'No preview available'

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-semibold text-zinc-100">Results</h1>
        <p className="text-sm text-zinc-500 mt-0.5">
          Review and copy your transformed content
        </p>
      </div>

      <div className="grid grid-cols-5 gap-6">
        {/* Left: original content */}
        <div className="col-span-2">
          <div className="card p-5 space-y-4 sticky top-8">
            <h2 className="text-sm font-semibold text-zinc-300 uppercase tracking-wider">
              Original content
            </h2>
            <div className="divider-amber" />
            <p className="text-sm text-zinc-400 leading-relaxed line-clamp-8">
              {sourceExcerpt}
            </p>
            <div className="divider-amber" />
            <div className="space-y-2">
              <div className="flex items-center justify-between">
                <span className="text-xs text-zinc-600">Type</span>
                <Badge variant="zinc">{source.type}</Badge>
              </div>
              <div className="flex items-center justify-between">
                <span className="text-xs text-zinc-600">Status</span>
                <Badge
                  variant={
                    source.status === 'READY'
                      ? 'green'
                      : source.status === 'FAILED'
                        ? 'red'
                        : 'amber'
                  }
                >
                  {source.status}
                </Badge>
              </div>
              {source.rawContent && (
                <div className="flex items-center justify-between">
                  <span className="text-xs text-zinc-600">Words</span>
                  <span className="text-xs text-zinc-400">
                    {wordCount(source.rawContent).toLocaleString()}
                  </span>
                </div>
              )}
              <div className="flex items-center justify-between">
                <span className="text-xs text-zinc-600">Created</span>
                <span className="text-xs text-zinc-400">
                  {new Date(source.createdAt).toLocaleDateString('en-US', {
                    month: 'short',
                    day: 'numeric',
                    year: 'numeric',
                  })}
                </span>
              </div>
            </div>
          </div>
        </div>

        {/* Right: transformations */}
        <div className="col-span-3 space-y-4">
          {transformations.length === 0 ? (
            <div className="card p-8 text-center">
              <div className="text-3xl mb-3 opacity-20">⚡</div>
              <p className="text-zinc-400 text-sm">
                No transformations yet. They will appear here once processing
                completes.
              </p>
            </div>
          ) : (
            <>
              <Tabs
                tabs={tabs}
                activeTab={activeFormat ?? ''}
                onChange={(v) => setActiveFormat(v as TransformationFormat)}
              />

              {activeTransformation && (
                <div className="card p-5 space-y-4">
                  {/* Status + actions */}
                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-2">
                      <Badge variant={statusVariant[activeTransformation.status]}>
                        {activeTransformation.status === 'PROCESSING' && (
                          <Spinner size="sm" className="mr-1" />
                        )}
                        {activeTransformation.status}
                      </Badge>
                      {activeTransformation.tokensUsed > 0 && (
                        <span className="text-xs text-zinc-600">
                          {activeTransformation.tokensUsed.toLocaleString()} tokens
                        </span>
                      )}
                    </div>
                    <div className="flex items-center gap-2">
                      <button
                        onClick={() => void handleCopy()}
                        disabled={!displayContent}
                        className="btn-secondary text-xs px-3 py-1.5"
                      >
                        Copy
                      </button>
                      <button
                        onClick={() => void handleRegenerate()}
                        disabled={
                          !!regenerating ||
                          activeTransformation.status === 'PROCESSING'
                        }
                        className="btn-ghost text-xs"
                      >
                        {regenerating === activeFormat ? (
                          <Spinner size="sm" />
                        ) : (
                          '↺'
                        )}{' '}
                        Regenerate
                      </button>
                      <button
                        onClick={handleDownload}
                        disabled={!displayContent}
                        className="btn-ghost text-xs"
                      >
                        ↓ .md
                      </button>
                    </div>
                  </div>

                  {/* Editable textarea */}
                  {activeTransformation.status === 'PROCESSING' ? (
                    <div className="flex items-center justify-center py-16 gap-3">
                      <Spinner size="md" />
                      <span className="text-sm text-amber-400">
                        Generating…
                      </span>
                    </div>
                  ) : activeTransformation.status === 'FAILED' ? (
                    <div className="rounded-lg bg-red-500/5 border border-red-500/20 p-4">
                      <p className="text-sm text-red-400">
                        Generation failed. Try regenerating.
                      </p>
                    </div>
                  ) : (
                    <textarea
                      className="input resize-none text-sm leading-relaxed font-mono"
                      rows={16}
                      value={displayContent}
                      onChange={(e) => {
                        if (activeFormat) {
                          setEditedContent((prev) => ({
                            ...prev,
                            [activeFormat]: e.target.value,
                          }))
                        }
                      }}
                      placeholder="Generated content will appear here…"
                    />
                  )}
                </div>
              )}
            </>
          )}
        </div>
      </div>
    </div>
  )
}
