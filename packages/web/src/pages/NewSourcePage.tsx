import { useState, type FormEvent } from 'react'
import { useNavigate } from 'react-router-dom'
import { clsx } from 'clsx'

import api from '@/lib/api'
import type { SourceType, Tone, TransformationFormat } from '@/types'
import { Tabs } from '@/components/ui/Tabs'
import { Spinner } from '@/components/ui/Spinner'

type InputMode = 'url' | 'text'

const TONES: { value: Tone; label: string; icon: string }[] = [
  { value: 'PROFESSIONAL', label: 'Professional', icon: '💼' },
  { value: 'CASUAL', label: 'Casual', icon: '😊' },
  { value: 'TECHNICAL', label: 'Technical', icon: '⚙️' },
  { value: 'STORYTELLING', label: 'Storytelling', icon: '📖' },
]

const FORMATS: {
  value: TransformationFormat
  label: string
  icon: string
  description: string
}[] = [
  { value: 'LINKEDIN', label: 'LinkedIn', icon: 'in', description: 'Professional post optimized for LinkedIn algorithm' },
  { value: 'TWITTER', label: 'Twitter', icon: '𝕏', description: 'Thread or single tweet with hooks' },
  { value: 'NEWSLETTER', label: 'Newsletter', icon: '✉', description: 'Email-ready newsletter section' },
  { value: 'CAROUSEL', label: 'Carousel', icon: '⧉', description: 'Slide-by-slide carousel content' },
  { value: 'SUMMARY', label: 'Summary', icon: '≡', description: 'Concise TL;DR summary' },
]

const PROGRESS_STEPS = ['Extracting content…', 'Analyzing…', 'Generating…']

function detectUrlType(url: string): SourceType {
  if (/youtube\.com|youtu\.be/.test(url)) return 'YOUTUBE'
  if (/twitter\.com|x\.com/.test(url)) return 'TWITTER'
  return 'ARTICLE'
}

export function NewSourcePage() {
  const navigate = useNavigate()
  const [inputMode, setInputMode] = useState<InputMode>('url')
  const [url, setUrl] = useState('')
  const [rawContent, setRawContent] = useState('')
  const [tone, setTone] = useState<Tone>('PROFESSIONAL')
  const [formats, setFormats] = useState<Set<TransformationFormat>>(
    new Set(['LINKEDIN']),
  )
  const [isSubmitting, setIsSubmitting] = useState(false)
  const [progressStep, setProgressStep] = useState(0)
  const [error, setError] = useState<string | null>(null)

  const detectedType: SourceType =
    inputMode === 'url' ? detectUrlType(url) : 'TEXT'

  const urlTypeIcon: Record<SourceType, string> = {
    YOUTUBE: '▶',
    TWITTER: '𝕏',
    ARTICLE: '📄',
    TEXT: '✎',
  }

  function toggleFormat(format: TransformationFormat) {
    setFormats((prev) => {
      const next = new Set(prev)
      if (next.has(format)) {
        if (next.size > 1) next.delete(format)
      } else {
        next.add(format)
      }
      return next
    })
  }

  async function handleSubmit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault()
    setError(null)
    setIsSubmitting(true)
    setProgressStep(0)

    const stepInterval = setInterval(() => {
      setProgressStep((s) => Math.min(s + 1, PROGRESS_STEPS.length - 1))
    }, 1800)

    try {
      const response = await api.post<{ id: string }>('/sources', {
        type: detectedType,
        ...(inputMode === 'url' ? { url } : { rawContent }),
        tone,
        formats: Array.from(formats),
      })
      clearInterval(stepInterval)
      navigate(`/sources/${response.data.id}`)
    } catch (err) {
      clearInterval(stepInterval)
      setError(err instanceof Error ? err.message : 'Failed to create source')
      setIsSubmitting(false)
    }
  }

  const canSubmit =
    !isSubmitting &&
    formats.size > 0 &&
    (inputMode === 'url' ? url.trim().length > 0 : rawContent.trim().length > 0)

  return (
    <div className="max-w-2xl mx-auto space-y-6">
      <div>
        <h1 className="text-2xl font-semibold text-zinc-100">Forge content</h1>
        <p className="text-sm text-zinc-500 mt-0.5">
          Add a source and choose how to transform it
        </p>
      </div>

      {/* Main card */}
      <form onSubmit={handleSubmit}>
        <div className="card overflow-hidden">
          {/* Input tabs */}
          <Tabs
            tabs={[
              { label: 'URL', value: 'url' },
              { label: 'Paste text', value: 'text' },
            ]}
            activeTab={inputMode}
            onChange={(v) => setInputMode(v as InputMode)}
            className="px-5 pt-4"
          />

          <div className="p-5 space-y-5">
            {inputMode === 'url' ? (
              <div>
                <label htmlFor="url-input" className="input-label">
                  URL
                </label>
                <div className="relative">
                  <span className="absolute left-3 top-1/2 -translate-y-1/2 text-zinc-400 text-sm">
                    {urlTypeIcon[detectedType]}
                  </span>
                  <input
                    id="url-input"
                    type="url"
                    className="input pl-8"
                    placeholder="https://youtube.com/watch?v=... or any article URL"
                    value={url}
                    onChange={(e) => setUrl(e.target.value)}
                    disabled={isSubmitting}
                  />
                </div>
              </div>
            ) : (
              <div>
                <label htmlFor="text-input" className="input-label">
                  Content
                </label>
                <textarea
                  id="text-input"
                  className="input resize-none"
                  rows={8}
                  placeholder="Paste your content here…"
                  value={rawContent}
                  onChange={(e) => setRawContent(e.target.value)}
                  disabled={isSubmitting}
                />
              </div>
            )}

            <div className="divider-amber" />

            {/* Tone selector */}
            <div>
              <p className="input-label">Tone</p>
              <div className="grid grid-cols-2 gap-2">
                {TONES.map((t) => (
                  <button
                    key={t.value}
                    type="button"
                    onClick={() => setTone(t.value)}
                    disabled={isSubmitting}
                    className={clsx(
                      'flex items-center gap-2.5 px-3 py-2.5 rounded-lg border text-sm font-medium',
                      'transition-all duration-150',
                      tone === t.value
                        ? 'bg-amber-500/10 border-amber-500/40 text-amber-300'
                        : 'bg-zinc-800/50 border-zinc-700 text-zinc-400 hover:border-zinc-600 hover:text-zinc-200',
                    )}
                  >
                    <span>{t.icon}</span>
                    {t.label}
                  </button>
                ))}
              </div>
            </div>

            <div className="divider-amber" />

            {/* Format checkboxes */}
            <div>
              <p className="input-label">Output formats</p>
              <div className="space-y-2">
                {FORMATS.map((f) => {
                  const selected = formats.has(f.value)
                  return (
                    <label
                      key={f.value}
                      className={clsx(
                        'flex items-center gap-3 px-3 py-3 rounded-lg border cursor-pointer',
                        'transition-all duration-150 select-none',
                        selected
                          ? 'bg-amber-500/5 border-amber-500/30'
                          : 'bg-zinc-800/30 border-zinc-800 hover:border-zinc-700',
                      )}
                    >
                      <input
                        type="checkbox"
                        className="sr-only"
                        checked={selected}
                        onChange={() => toggleFormat(f.value)}
                        disabled={isSubmitting}
                      />
                      <span
                        className={clsx(
                          'flex-shrink-0 w-5 h-5 rounded border flex items-center justify-center text-xs font-bold',
                          selected
                            ? 'bg-amber-500 border-amber-500 text-zinc-950'
                            : 'border-zinc-600 bg-zinc-800',
                        )}
                      >
                        {selected && '✓'}
                      </span>
                      <span
                        className={clsx(
                          'w-7 h-7 rounded flex items-center justify-center text-xs font-bold',
                          selected
                            ? 'bg-amber-500/20 text-amber-400'
                            : 'bg-zinc-700 text-zinc-400',
                        )}
                      >
                        {f.icon}
                      </span>
                      <div className="flex-1 min-w-0">
                        <p
                          className={clsx(
                            'text-sm font-medium',
                            selected ? 'text-zinc-100' : 'text-zinc-400',
                          )}
                        >
                          {f.label}
                        </p>
                        <p className="text-xs text-zinc-600">{f.description}</p>
                      </div>
                    </label>
                  )
                })}
              </div>
            </div>

            {error && (
              <p className="text-xs text-red-400 bg-red-500/10 border border-red-500/20 rounded-lg px-3 py-2">
                {error}
              </p>
            )}

            {/* Progress */}
            {isSubmitting && (
              <div className="space-y-3 py-2">
                <div className="flex items-center gap-3">
                  <Spinner size="sm" />
                  <span className="text-sm text-amber-400 font-medium">
                    {PROGRESS_STEPS[progressStep]}
                  </span>
                </div>
                <div className="h-1.5 bg-zinc-800 rounded-full overflow-hidden">
                  <div
                    className="h-full bg-amber-500 rounded-full transition-all duration-700"
                    style={{
                      width: `${((progressStep + 1) / PROGRESS_STEPS.length) * 100}%`,
                    }}
                  />
                </div>
              </div>
            )}

            <button
              type="submit"
              disabled={!canSubmit}
              className="btn-primary w-full py-3 text-base"
            >
              {isSubmitting ? (
                <>
                  <Spinner size="sm" />
                  Processing…
                </>
              ) : (
                'Forge it →'
              )}
            </button>
          </div>
        </div>
      </form>
    </div>
  )
}
