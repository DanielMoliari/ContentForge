import { clsx } from 'clsx'

export interface Tab {
  label: string
  value: string
  icon?: React.ReactNode
}

interface TabsProps {
  tabs: Tab[]
  activeTab: string
  onChange: (value: string) => void
  className?: string
}

export function Tabs({ tabs, activeTab, onChange, className }: TabsProps) {
  return (
    <div
      className={clsx('flex gap-0 border-b border-zinc-800', className)}
      role="tablist"
    >
      {tabs.map((tab) => {
        const isActive = tab.value === activeTab
        return (
          <button
            key={tab.value}
            role="tab"
            aria-selected={isActive}
            onClick={() => onChange(tab.value)}
            className={clsx(
              'inline-flex items-center gap-2 px-4 py-2.5 text-sm font-medium',
              'border-b-2 -mb-px transition-all duration-150',
              'focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-amber-500/50',
              isActive
                ? 'border-amber-500 text-zinc-100'
                : 'border-transparent text-zinc-500 hover:text-zinc-300 hover:border-zinc-600',
            )}
          >
            {tab.icon && <span className="opacity-80">{tab.icon}</span>}
            {tab.label}
          </button>
        )
      })}
    </div>
  )
}
