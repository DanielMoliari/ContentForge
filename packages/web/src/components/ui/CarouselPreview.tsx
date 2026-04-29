import { useMemo } from 'react'
import { clsx } from 'clsx'

interface CarouselPreviewProps {
  content: string
  className?: string
}

interface Slide {
  index: number
  title: string
  bullets: string[]
  raw: string
}

function parseSlides(content: string): Slide[] | null {
  const pattern = /---\s*SLIDE\s+(\d+)\s*---/gi
  const parts = content.split(pattern)

  // parts: [before, slideNum, text, slideNum, text, ...]
  if (parts.length < 3) return null

  const slides: Slide[] = []

  for (let i = 1; i < parts.length; i += 2) {
    const indexStr = parts[i] ?? ''
    const index = parseInt(indexStr, 10)
    const rawPart = parts[i + 1]
    const raw = (rawPart ?? '').trim()
    const lines = raw.split('\n').filter((l) => l.trim() !== '')
    const title = lines[0] ?? ''
    const bullets = lines.slice(1).map((l) =>
      l.replace(/^[-*•]\s*/, '').trim(),
    )
    slides.push({ index, title, bullets, raw })
  }

  return slides.length > 0 ? slides : null
}

function CoverSlide({ slide }: { slide: Slide }) {
  const subtitle = slide.bullets[0] ?? ''
  return (
    <div className="flex flex-col justify-center h-full p-4">
      <p className="text-amber-400 text-xs uppercase tracking-widest font-semibold mb-2">
        Slide 1
      </p>
      <h2 className="text-base font-bold text-zinc-100 leading-tight">
        {slide.title}
      </h2>
      {subtitle && (
        <p className="mt-2 text-sm text-amber-400/80">{subtitle}</p>
      )}
    </div>
  )
}

function ContentSlide({ slide }: { slide: Slide }) {
  return (
    <div className="flex flex-col h-full p-4">
      <p className="text-xs uppercase tracking-widest font-semibold text-zinc-500 mb-2">
        {slide.title}
      </p>
      <ul className="space-y-1.5 flex-1">
        {slide.bullets.map((b, i) => (
          <li key={i} className="flex gap-2 text-xs text-zinc-300 leading-snug">
            <span className="text-amber-500 shrink-0 mt-0.5">•</span>
            <span>{b}</span>
          </li>
        ))}
      </ul>
    </div>
  )
}

function SummarySlide({ slide }: { slide: Slide }) {
  return (
    <div className="flex flex-col h-full p-4 bg-amber-500/10">
      <p className="text-amber-400 text-xs uppercase tracking-widest font-semibold mb-2">
        In Summary
      </p>
      <h3 className="text-sm font-semibold text-zinc-100 mb-2">{slide.title}</h3>
      <ul className="space-y-1 flex-1">
        {slide.bullets.map((b, i) => (
          <li key={i} className="text-xs text-zinc-300 leading-snug">
            {b}
          </li>
        ))}
      </ul>
    </div>
  )
}

function CTASlide({ slide }: { slide: Slide }) {
  return (
    <div className="flex flex-col items-center justify-center h-full p-4 bg-zinc-800/60 text-center">
      <h3 className="text-sm font-bold text-zinc-100 mb-2">{slide.title}</h3>
      {slide.bullets.map((b, i) => (
        <p key={i} className="text-xs text-zinc-400 leading-snug">
          {b}
        </p>
      ))}
    </div>
  )
}

function SlideCard({ slide, total }: { slide: Slide; total: number }) {
  const isCover = slide.index === 1
  const isSummary = slide.index === 8
  const isCTA = slide.index >= 9 || slide.index === total

  return (
    <div
      className={clsx(
        'shrink-0 w-[200px] h-[260px] rounded-xl border border-zinc-700 bg-zinc-800 overflow-hidden',
      )}
    >
      {isCTA ? (
        <CTASlide slide={slide} />
      ) : isSummary ? (
        <SummarySlide slide={slide} />
      ) : isCover ? (
        <CoverSlide slide={slide} />
      ) : (
        <ContentSlide slide={slide} />
      )}
    </div>
  )
}

export function CarouselPreview({ content, className }: CarouselPreviewProps) {
  const slides = useMemo(() => parseSlides(content), [content])

  if (!slides) {
    return (
      <div className={clsx('card p-4', className)}>
        <textarea
          readOnly
          value={content}
          className="input font-mono text-xs resize-none h-48 opacity-70"
        />
      </div>
    )
  }

  return (
    <div className={clsx('space-y-3', className)}>
      <div className="flex items-center gap-2">
        <span className="badge-zinc">{slides.length} slides</span>
      </div>
      <div className="flex gap-3 overflow-x-auto pb-3 snap-x snap-mandatory">
        {slides.map((slide) => (
          <div key={slide.index} className="snap-start">
            <SlideCard slide={slide} total={slides.length} />
          </div>
        ))}
      </div>
    </div>
  )
}
