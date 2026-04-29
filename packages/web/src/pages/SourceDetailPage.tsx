import { useState } from 'react'
import { useParams } from 'react-router-dom'
import { useQueryClient } from '@tanstack/react-query'

import { useSource } from '@/hooks/useSource'
import { useUpdateTransformation, useRegenerateTransformation } from '@/hooks/useTransformations'
import { useToastStore } from '@/stores/toastStore'
import { Badge } from '@/components/ui/Badge'
import { Spinner } from '@/components/ui/Spinner'
import { Tabs } from '@/components/ui/Tabs'
import { ContentEditor } from '@/components/ui/ContentEditor'
import { CarouselPreview } from '@/components/ui/CarouselPreview'
import type { SourceType, SourceStatus, TransformationFormat } from '@/types'

const TYPE_VARIANT: Record<SourceType, 'amber' | 'green' | 'zinc' | 'red'> = {
  YOUTUBE: 'red',
  ARTICLE: 'zinc',
  TWITTER: 'zinc',
  TEXT: 'zinc',
}

const STATUS_VARIANT: Record<SourceStatus, 'amber' | 'green' | 'zinc' | 'red'> = {
  PENDING: 'zinc',
  EXTRACTING: 'amber',
  ANALYZING: 'amber',
  READY: 'green',
  FAILED: 'red',
}

const FORMAT_ICONS: Record<TransformationFormat, string> = {
  LINKEDIN: 'in',
  TWITTER: '𝕏',
  NEWSLETTER: '✉',
  CAROUSEL: '⧉',
  SUMMARY: '≡',
}

const FORMAT_LABELS: Record<TransformationFormat, string> = {
  LINKEDIN: 'LinkedIn',
  TWITTER: 'Twitter',
  NEWSLETTER: 'Newsletter',
  CAROUSEL: 'Carousel',
  SUMMARY: 'Summary',
}

export default function SourceDetailPage() {
  const { id } = useParams<{ id: string }>()
  const queryClient = useQueryClient()
  const addToast = useToastStore((s) => s.add)

  const { data: source, isLoading, error } = useSource(id)

  const updateMutation = useUpdateTransformation()
  const regenerateMutation = useRegenerateTransformation()

  const transformations = source?.transformations ?? []
  const formats = transformations.map((t) => t.format)
  const [activeFormat, setActiveFormat] = useState<TransformationFormat | null>(null)

  const currentFormat = activeFormat ?? formats[0] ?? null
  const activeTransformation = transformations.find((t) => t.format === currentFormat) ?? null

  async function handleSave(transformationId: string, content: string) {
    try {
      await updateMutation.mutateAsync({ id: transformationId, content })
      addToast('Changes saved', 'success')
    } catch {
      addToast('Failed to save changes', 'error')
    }
  }

  async function handleRegenerate(transformationId: string) {
    try {
      await regenerateMutation.mutateAsync(transformationId)
      queryClient.invalidateQueries({ queryKey: ['source', id] })
      addToast('Regeneration started', 'success')
    } catch {
      addToast('Regeneration failed', 'error')
    }
  }

  if (isLoading) {
    return (
      <div className="grid grid-cols-5 gap-6">
        <div className="col-span-2 space-y-4">
          <div className="card p-5 space-y-4">
            <div className="flex gap-2">
              <div className="skeleton h-5 w-20 rounded-md" />
              <div className="skeleton h-5 w-16 rounded-md" />
            </div>
            <div className="skeleton h-4 w-full rounded" />
            <div className="skeleton h-4 w-4/5 rounded" />
            <div className="skeleton h-24 w-full rounded" />
          </div>
        </div>
        <div className="col-span-3">
          <div className="card p-5 space-y-4">
            <div className="skeleton h-8 w-full rounded-lg" />
            <div className="skeleton h-64 w-full rounded-lg" />
          </div>
        </div>
      </div>
    )
  }

  if (error || !source) {
    return (
      <div className="card p-6 border-red-500/20 bg-red-500/5">
        <p className="text-red-400 text-sm font-medium">
          {error instanceof Error ? error.message : 'Source not found'}
        </p>
      </div>
    )
  }

  const wordCount = source.rawContent
    ? source.rawContent.trim().split(/\s+/).filter(Boolean).length
    : 0

  const tabs = transformations.map((t) => ({
    label: FORMAT_LABELS[t.format],
    value: t.format,
    icon: <span className="text-xs font-bold">{FORMAT_ICONS[t.format]}</span>,
  }))

  return (
    <div className="grid grid-cols-5 gap-6">
      {/* Left column — sticky */}
      <div className="col-span-2">
        <div className="sticky top-6 space-y-4">
          <div className="card p-5 space-y-4">
            {/* Header badges */}
            <div className="flex items-center gap-2 flex-wrap">
              <Badge variant={TYPE_VARIANT[source.type]}>{source.type}</Badge>
              <Badge variant={STATUS_VARIANT[source.status]}>
                {source.status === 'EXTRACTING' && (
                  <Spinner size="sm" />
                )}
                {source.status === 'ANALYZING' && (
                  <Spinner size="sm" />
                )}
                {source.status}
              </Badge>
            </div>

            {/* Processing status text */}
            {source.status === 'EXTRACTING' && (
              <div className="flex items-center gap-2 text-sm text-amber-400">
                <Spinner size="sm" />
                <span>Extracting content…</span>
              </div>
            )}
            {source.status === 'ANALYZING' && (
              <div className="flex items-center gap-2 text-sm text-amber-400">
                <Spinner size="sm" />
                <span>Analyzing…</span>
              </div>
            )}

            {/* URL */}
            {source.url && (
              <a
                href={source.url}
                target="_blank"
                rel="noopener noreferrer"
                className="block text-amber-400 hover:underline text-sm truncate"
              >
                {source.url}
              </a>
            )}

            {/* Excerpt */}
            <p className="text-zinc-400 text-sm leading-relaxed">
              {source.rawContent
                ? source.rawContent.slice(0, 400)
                : 'No preview available'}
            </p>

            <div className="divider-amber" />

            {/* Metadata */}
            <div className="space-y-2 text-sm">
              <div className="flex justify-between">
                <span className="text-zinc-500">Type</span>
                <span className="text-zinc-300">{source.type}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-zinc-500">Status</span>
                <span className="text-zinc-300">{source.status}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-zinc-500">Words</span>
                <span className="text-zinc-300">{wordCount.toLocaleString()}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-zinc-500">Created</span>
                <span className="text-zinc-300">
                  {new Date(source.createdAt).toLocaleDateString()}
                </span>
              </div>
            </div>
          </div>

          {/* Failed error card */}
          {source.status === 'FAILED' && (
            <div className="card p-4 border-red-500/30 bg-red-500/5">
              <p className="text-red-400 text-sm font-medium">Processing failed</p>
              {'errorMessage' in source && typeof (source as { errorMessage?: string }).errorMessage === 'string' && (
                <p className="text-red-400/70 text-xs mt-1">
                  {(source as { errorMessage?: string }).errorMessage}
                </p>
              )}
            </div>
          )}
        </div>
      </div>

      {/* Right column */}
      <div className="col-span-3 space-y-4">
        {transformations.length === 0 ? (
          <div className="card p-10 flex flex-col items-center justify-center space-y-3 text-center">
            <div className="text-4xl opacity-20">⚡</div>
            <p className="text-zinc-300 font-medium">No transformations yet</p>
            <p className="text-sm text-zinc-500">
              Transformations will appear here once the source is processed.
            </p>
          </div>
        ) : (
          <div className="card overflow-hidden">
            <Tabs
              tabs={tabs}
              activeTab={currentFormat ?? ''}
              onChange={(v) => setActiveFormat(v as TransformationFormat)}
              className="px-4 pt-3"
            />
            <div className="p-4 space-y-4">
              {activeTransformation && (
                <>
                  <ContentEditor
                    transformation={activeTransformation}
                    onSave={(content) => handleSave(activeTransformation.id, content)}
                    onRegenerate={() => handleRegenerate(activeTransformation.id)}
                  />
                  {activeTransformation.format === 'CAROUSEL' &&
                    activeTransformation.status === 'DONE' &&
                    activeTransformation.content && (
                      <CarouselPreview content={activeTransformation.content} />
                    )}
                </>
              )}
            </div>
          </div>
        )}
      </div>
    </div>
  )
}
