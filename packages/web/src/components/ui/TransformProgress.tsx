import { useEffect, useRef } from 'react'
import { useQueryClient } from '@tanstack/react-query'
import { clsx } from 'clsx'

import { useSource } from '@/hooks/useSource'
import { getToken } from '@/lib/auth'
import { Spinner } from '@/components/ui/Spinner'
import type { Source, TransformationFormat, TransformationStatus } from '@/types'

interface TransformProgressProps {
  source: Source
  onComplete?: () => void
}

const FORMAT_LABELS: Record<TransformationFormat, string> = {
  LINKEDIN: 'LinkedIn',
  TWITTER: 'Twitter Thread',
  NEWSLETTER: 'Newsletter',
  CAROUSEL: 'Carousel',
  SUMMARY: 'Summary',
}

const FORMAT_ICONS: Record<TransformationFormat, string> = {
  LINKEDIN: 'in',
  TWITTER: '𝕏',
  NEWSLETTER: '✉',
  CAROUSEL: '⧉',
  SUMMARY: '≡',
}

const SOURCE_STEP_LABELS: Record<string, string> = {
  EXTRACTING: 'Extracting content…',
  ANALYZING: 'Analyzing content…',
}

function StatusBadge({ status }: { status: TransformationStatus }) {
  if (status === 'QUEUED') return <span className="badge-zinc">Queued</span>
  if (status === 'PROCESSING') return <span className="badge-amber">Processing</span>
  if (status === 'DONE') return <span className="badge-green">Done</span>
  return <span className="badge-red">Failed</span>
}

function ProgressBar({ status }: { status: TransformationStatus }) {
  if (status === 'QUEUED') {
    return (
      <div className="h-1 w-full rounded-full bg-zinc-800" />
    )
  }
  if (status === 'PROCESSING') {
    return (
      <div className="h-1 w-full rounded-full bg-zinc-800 overflow-hidden">
        <div className="h-full w-1/2 rounded-full bg-amber-500 animate-pulse" />
      </div>
    )
  }
  if (status === 'DONE') {
    return (
      <div className="h-1 w-full rounded-full bg-emerald-500/30">
        <div className="h-full w-full rounded-full bg-emerald-500" />
      </div>
    )
  }
  return (
    <div className="h-1 w-full rounded-full bg-red-500/30">
      <div className="h-full w-full rounded-full bg-red-500/60" />
    </div>
  )
}

export function TransformProgress({ source, onComplete }: TransformProgressProps) {
  const { data: liveSource } = useSource(source.id)
  const current = liveSource ?? source
  const calledComplete = useRef(false)
  const queryClient = useQueryClient()

  const transformations = current.transformations ?? []
  const total = transformations.length
  const doneCount = transformations.filter((t) => t.status === 'DONE').length
  const failedCount = transformations.filter((t) => t.status === 'FAILED').length
  const allSettled = total > 0 && doneCount + failedCount === total

  useEffect(() => {
    if (allSettled) return
    const token = getToken()
    if (!token) return
    const url = `/api/sse/source/${source.id}?token=${encodeURIComponent(token)}`
    const es = new EventSource(url)
    es.onmessage = () => {
      void queryClient.invalidateQueries({ queryKey: ['source', source.id] })
    }
    es.onerror = () => {
      es.close()
    }
    return () => es.close()
  }, [source.id, allSettled, queryClient])

  useEffect(() => {
    if (allSettled && !calledComplete.current) {
      calledComplete.current = true
      const timer = setTimeout(() => {
        onComplete?.()
      }, 1000)
      return () => clearTimeout(timer)
    }
  }, [allSettled, onComplete])

  if (current.status === 'FAILED') {
    return (
      <div className="card p-4 border-red-500/30 bg-red-500/5">
        <p className="text-red-400 text-sm font-medium">Processing failed</p>
        <p className="text-red-400/70 text-xs mt-1">
          An error occurred while processing this source.
        </p>
      </div>
    )
  }

  const stepLabel = SOURCE_STEP_LABELS[current.status]

  return (
    <div className="space-y-3">
      {stepLabel && (
        <div className="flex items-center gap-2 text-sm text-amber-400">
          <Spinner size="sm" />
          <span>{stepLabel}</span>
        </div>
      )}

      {total > 0 && (
        <div className="flex items-center justify-between text-xs text-zinc-500 mb-1">
          <span>Transformations</span>
          <span>
            <span className={clsx(doneCount === total ? 'text-emerald-400' : 'text-zinc-300')}>
              {doneCount}
            </span>
            {' of '}
            {total} complete
          </span>
        </div>
      )}

      <div className="space-y-2">
        {transformations.map((t) => (
          <div key={t.id} className="card p-3 space-y-2">
            <div className="flex items-center gap-2">
              <span className="text-base leading-none w-5 text-center text-zinc-400">
                {FORMAT_ICONS[t.format]}
              </span>
              <span className="flex-1 text-sm text-zinc-300 font-medium">
                {FORMAT_LABELS[t.format]}
              </span>
              <div className="flex items-center gap-1.5">
                {t.status === 'PROCESSING' && <Spinner size="sm" />}
                {t.status === 'DONE' && (
                  <span className="text-emerald-400 text-sm">✓</span>
                )}
                {t.status === 'FAILED' && (
                  <span className="text-red-400 text-sm">✕</span>
                )}
                <StatusBadge status={t.status} />
              </div>
            </div>
            <ProgressBar status={t.status} />
          </div>
        ))}
      </div>
    </div>
  )
}
