import { clsx } from 'clsx'

import type { Tone } from '@/types'

interface ToneSelectorProps {
  value: Tone
  onChange: (tone: Tone) => void
  disabled?: boolean
}

interface ToneMeta {
  value: Tone
  label: string
  desc: string
}

const TONES: ToneMeta[] = [
  { value: 'PROFESSIONAL', label: 'Professional', desc: 'Polished & authoritative' },
  { value: 'CASUAL', label: 'Casual', desc: 'Friendly & human' },
  { value: 'TECHNICAL', label: 'Technical', desc: 'Deep & precise' },
  { value: 'STORYTELLING', label: 'Storytelling', desc: 'Narrative-first' },
]

export function ToneSelector({ value, onChange, disabled = false }: ToneSelectorProps) {
  return (
    <div className="flex flex-wrap gap-2" role="group" aria-label="Select tone">
      {TONES.map((tone) => {
        const isActive = value === tone.value
        return (
          <button
            key={tone.value}
            type="button"
            onClick={() => onChange(tone.value)}
            disabled={disabled}
            title={tone.desc}
            aria-pressed={isActive}
            className={clsx(
              'px-3 py-1.5 rounded-full text-sm font-medium transition-all duration-150',
              'focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-amber-500/50',
              'disabled:opacity-40 disabled:cursor-not-allowed',
              isActive
                ? 'bg-amber-500 text-zinc-950 font-semibold shadow-amber-glow-sm'
                : 'bg-zinc-800 border border-zinc-700 text-zinc-400 hover:border-zinc-500 hover:text-zinc-300',
            )}
          >
            {tone.label}
          </button>
        )
      })}
    </div>
  )
}
