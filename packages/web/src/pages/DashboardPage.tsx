import { useEffect, useState } from 'react'
import { useNavigate } from 'react-router-dom'

import api from '@/lib/api'
import type { Source, SourceStatus, SourceType } from '@/types'
import { Badge } from '@/components/ui/Badge'

const typeIcon: Record<SourceType, string> = {
  YOUTUBE: '▶',
  ARTICLE: '📄',
  TWITTER: '𝕏',
  TEXT: '✎',
}

const statusVariant: Record<
  SourceStatus,
  'amber' | 'green' | 'zinc' | 'red' | 'blue'
> = {
  PENDING: 'zinc',
  EXTRACTING: 'amber',
  ANALYZING: 'amber',
  READY: 'green',
  FAILED: 'red',
}

function SkeletonCard() {
  return (
    <div className="card p-5 space-y-3">
      <div className="flex items-center justify-between">
        <div className="skeleton h-5 w-16 rounded-md" />
        <div className="skeleton h-5 w-12 rounded-md" />
      </div>
      <div className="skeleton h-4 w-full rounded" />
      <div className="skeleton h-4 w-3/4 rounded" />
      <div className="flex items-center justify-between pt-1">
        <div className="skeleton h-3 w-20 rounded" />
        <div className="skeleton h-3 w-16 rounded" />
      </div>
    </div>
  )
}

export function DashboardPage() {
  const navigate = useNavigate()
  const [sources, setSources] = useState<Source[]>([])
  const [isLoading, setIsLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)

  useEffect(() => {
    let cancelled = false

    async function fetchSources() {
      try {
        const response = await api.get<Source[]>('/sources')
        if (!cancelled) setSources(response.data)
      } catch (err) {
        if (!cancelled)
          setError(err instanceof Error ? err.message : 'Failed to load sources')
      } finally {
        if (!cancelled) setIsLoading(false)
      }
    }

    void fetchSources()
    return () => {
      cancelled = true
    }
  }, [])

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-semibold text-zinc-100">Your content</h1>
          <p className="text-sm text-zinc-500 mt-0.5">
            All sources and their transformations
          </p>
        </div>
        <button
          onClick={() => navigate('/new')}
          className="btn-primary"
        >
          <span className="text-base leading-none">＋</span>
          New
        </button>
      </div>

      {error && (
        <div className="card p-4 border-red-500/20 bg-red-500/5">
          <p className="text-sm text-red-400">{error}</p>
        </div>
      )}

      {/* Grid */}
      {isLoading ? (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {Array.from({ length: 6 }).map((_, i) => (
            <SkeletonCard key={i} />
          ))}
        </div>
      ) : sources.length === 0 ? (
        <div className="flex flex-col items-center justify-center py-24 space-y-4">
          <div className="text-5xl opacity-20">⚡</div>
          <div className="text-center space-y-1">
            <p className="text-zinc-300 font-medium">No content yet</p>
            <p className="text-sm text-zinc-500">
              Start by adding a URL or pasting text.
            </p>
          </div>
          <button
            onClick={() => navigate('/new')}
            className="btn-primary mt-2"
          >
            Add your first source
          </button>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {sources.map((source) => (
            <button
              key={source.id}
              onClick={() => navigate(`/sources/${source.id}`)}
              className="card-hover p-5 text-left space-y-3 w-full"
            >
              <div className="flex items-center justify-between">
                <Badge variant="zinc">
                  <span>{typeIcon[source.type]}</span>
                  {source.type}
                </Badge>
                <Badge variant={statusVariant[source.status]}>
                  {source.status}
                </Badge>
              </div>

              <p className="text-sm text-zinc-300 line-clamp-2 leading-relaxed">
                {source.url ?? source.rawContent ?? 'No preview available'}
              </p>

              <div className="flex items-center justify-between pt-1">
                <span className="text-xs text-zinc-600">
                  {new Date(source.createdAt).toLocaleDateString('en-US', {
                    month: 'short',
                    day: 'numeric',
                    year: 'numeric',
                  })}
                </span>
                {source.transformations && source.transformations.length > 0 && (
                  <span className="text-xs text-zinc-500">
                    {source.transformations.length} transformation
                    {source.transformations.length !== 1 ? 's' : ''}
                  </span>
                )}
              </div>
            </button>
          ))}
        </div>
      )}
    </div>
  )
}
