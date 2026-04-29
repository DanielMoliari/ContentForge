import { NavLink, Outlet } from 'react-router-dom'
import { clsx } from 'clsx'

import { useAuth } from '@/hooks/useAuth'
import { Badge } from '@/components/ui/Badge'

interface NavItem {
  label: string
  to: string
  icon: string
}

const navItems: NavItem[] = [
  { label: 'Dashboard', to: '/dashboard', icon: '⊞' },
  { label: 'New', to: '/new', icon: '＋' },
  { label: 'Templates', to: '/templates', icon: '◧' },
  { label: 'Usage', to: '/usage', icon: '◑' },
  { label: 'Settings', to: '/settings', icon: '⚙' },
]

export function AppLayout() {
  const { user, logout } = useAuth()

  return (
    <div className="flex min-h-screen bg-zinc-950">
      {/* Sidebar */}
      <aside className="fixed inset-y-0 left-0 w-60 flex flex-col bg-zinc-925 border-r border-zinc-800 z-30">
        {/* Logo */}
        <div className="flex items-center gap-2.5 px-5 py-5 border-b border-zinc-800">
          <span className="text-amber-500 text-xl">⚡</span>
          <span className="font-semibold text-zinc-100 tracking-tight text-base">
            ContentForge
          </span>
        </div>

        {/* Navigation */}
        <nav className="flex-1 px-3 py-4 space-y-0.5" aria-label="Main navigation">
          {navItems.map((item) => (
            <NavLink
              key={item.to}
              to={item.to}
              end={item.to === '/'}
              className={({ isActive }) =>
                clsx(
                  'flex items-center gap-3 px-3 py-2 rounded-lg text-sm font-medium',
                  'transition-all duration-150',
                  isActive
                    ? 'bg-zinc-800 text-amber-400'
                    : 'text-zinc-400 hover:text-zinc-100 hover:bg-zinc-800/50',
                )
              }
            >
              <span className="text-base leading-none">{item.icon}</span>
              {item.label}
            </NavLink>
          ))}
        </nav>

        {/* User footer */}
        <div className="px-3 py-4 border-t border-zinc-800 space-y-3">
          {user && (
            <div className="px-3 py-2 rounded-lg bg-zinc-900">
              <p className="text-xs text-zinc-300 font-medium truncate">
                {user.email}
              </p>
              <div className="mt-1">
                <Badge
                  variant={
                    user.plan === 'PRO'
                      ? 'amber'
                      : user.plan === 'TEAM'
                        ? 'blue'
                        : 'zinc'
                  }
                >
                  {user.plan}
                </Badge>
              </div>
            </div>
          )}
          <button
            onClick={logout}
            className="w-full btn-ghost text-zinc-500 hover:text-red-400 justify-start text-xs"
          >
            <span>→</span>
            Sign out
          </button>
        </div>
      </aside>

      {/* Main content */}
      <main className="flex-1 ml-60 min-h-screen overflow-y-auto">
        <div className="p-8">
          <Outlet />
        </div>
      </main>
    </div>
  )
}
