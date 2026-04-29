import { clsx } from 'clsx'

type BadgeVariant = 'amber' | 'green' | 'zinc' | 'red' | 'blue'

interface BadgeProps {
  variant?: BadgeVariant
  children: React.ReactNode
  className?: string
}

const variantMap: Record<BadgeVariant, string> = {
  amber: 'badge-amber',
  green: 'badge-green',
  zinc: 'badge-zinc',
  red: 'badge-red',
  blue: 'badge bg-blue-500/10 text-blue-400 border border-blue-500/20',
}

export function Badge({ variant = 'zinc', children, className }: BadgeProps) {
  return (
    <span className={clsx(variantMap[variant], className)}>{children}</span>
  )
}
