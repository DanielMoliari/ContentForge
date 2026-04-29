import { clsx } from 'clsx'

import { useToastStore, type ToastType } from '@/stores/toastStore'

const typeStyles: Record<ToastType, string> = {
  success: 'bg-zinc-900 border-amber-500/40 text-amber-300',
  error: 'bg-zinc-900 border-red-500/40 text-red-300',
  info: 'bg-zinc-900 border-zinc-700 text-zinc-200',
}

const iconMap: Record<ToastType, string> = {
  success: '✓',
  error: '✕',
  info: 'i',
}

const iconBg: Record<ToastType, string> = {
  success: 'bg-amber-500/20 text-amber-400',
  error: 'bg-red-500/20 text-red-400',
  info: 'bg-zinc-700 text-zinc-400',
}

export function ToastContainer() {
  const { toasts, remove } = useToastStore()

  return (
    <div
      className="fixed bottom-6 right-6 z-50 flex flex-col gap-2"
      aria-live="polite"
      aria-label="Notifications"
    >
      {toasts.map((toast) => (
        <div
          key={toast.id}
          className={clsx(
            'flex items-center gap-3 px-4 py-3 rounded-xl border shadow-card-hover',
            'animate-slide-up min-w-[280px] max-w-[360px]',
            typeStyles[toast.type],
          )}
          role="alert"
        >
          <span
            className={clsx(
              'flex-shrink-0 w-5 h-5 rounded-full flex items-center justify-center text-xs font-bold',
              iconBg[toast.type],
            )}
          >
            {iconMap[toast.type]}
          </span>
          <p className="flex-1 text-sm font-medium">{toast.message}</p>
          <button
            onClick={() => remove(toast.id)}
            className="flex-shrink-0 text-zinc-500 hover:text-zinc-300 transition-colors text-lg leading-none"
            aria-label="Dismiss notification"
          >
            ×
          </button>
        </div>
      ))}
    </div>
  )
}
