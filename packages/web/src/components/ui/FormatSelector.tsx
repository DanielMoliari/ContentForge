import { clsx } from 'clsx'

import type { TransformationFormat } from '@/types'

interface FormatSelectorProps {
  selected: TransformationFormat[]
  onChange: (formats: TransformationFormat[]) => void
  disabled?: boolean
}

interface FormatMeta {
  value: TransformationFormat
  label: string
  icon: string
  desc: string
}

const FORMATS: FormatMeta[] = [
  {
    value: 'LINKEDIN',
    label: 'LinkedIn',
    icon: 'in',
    desc: 'Professional post with hooks',
  },
  {
    value: 'TWITTER',
    label: 'Twitter Thread',
    icon: '𝕏',
    desc: 'Numbered thread, punchy',
  },
  {
    value: 'NEWSLETTER',
    label: 'Newsletter',
    icon: '✉',
    desc: 'Editorial storytelling',
  },
  {
    value: 'CAROUSEL',
    label: 'Carousel',
    icon: '⧉',
    desc: 'Slide-by-slide content',
  },
  {
    value: 'SUMMARY',
    label: 'Summary',
    icon: '≡',
    desc: 'Executive briefing',
  },
]

export function FormatSelector({
  selected,
  onChange,
  disabled = false,
}: FormatSelectorProps) {
  function toggle(format: TransformationFormat) {
    if (disabled) return
    if (selected.includes(format)) {
      onChange(selected.filter((f) => f !== format))
    } else {
      onChange([...selected, format])
    }
  }

  return (
    <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
      {FORMATS.map((fmt) => {
        const isSelected = selected.includes(fmt.value)
        return (
          <button
            key={fmt.value}
            type="button"
            onClick={() => toggle(fmt.value)}
            disabled={disabled}
            aria-pressed={isSelected}
            className={clsx(
              'card flex flex-col items-start gap-1.5 p-3 rounded-xl border transition-all duration-150',
              'focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-amber-500/50',
              'disabled:opacity-40 disabled:cursor-not-allowed',
              isSelected
                ? 'border-amber-500 bg-amber-500/10 text-amber-400'
                : 'border-zinc-700 text-zinc-500 hover:border-zinc-600 hover:text-zinc-400',
            )}
          >
            <span
              className={clsx(
                'text-2xl leading-none font-bold',
                isSelected ? 'text-amber-400' : 'text-zinc-500',
              )}
            >
              {fmt.icon}
            </span>
            <span className="text-sm font-semibold leading-tight">
              {fmt.label}
            </span>
            <span
              className={clsx(
                'text-xs leading-tight',
                isSelected ? 'text-amber-400/70' : 'text-zinc-600',
              )}
            >
              {fmt.desc}
            </span>
          </button>
        )
      })}
    </div>
  )
}
