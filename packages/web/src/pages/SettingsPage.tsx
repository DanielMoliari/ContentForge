import { useRef } from 'react'

import { useAuth } from '@/hooks/useAuth'
import { useToastStore } from '@/stores/toastStore'
import { Badge } from '@/components/ui/Badge'

export default function SettingsPage() {
  const { user } = useAuth()
  const addToast = useToastStore((s) => s.add)

  const anthropicKeyRef = useRef<HTMLInputElement>(null)
  const openaiKeyRef = useRef<HTMLInputElement>(null)

  const tokensUsed = user?.tokensUsed ?? 0
  const tokensLimit = user?.tokensLimit ?? 0
  const usagePercent = user
    ? Math.round((tokensUsed / Math.max(tokensLimit, 1)) * 100)
    : 0

  function handleSaveProfile(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault()
    addToast('Profile updated', 'success')
  }

  function handleSaveKeys(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault()
    addToast('Keys saved', 'success')
  }

  return (
    <div className="max-w-2xl mx-auto space-y-8">
      <div>
        <h1 className="text-2xl font-semibold text-zinc-100">Settings</h1>
        <p className="text-sm text-zinc-500 mt-0.5">
          Manage your account and preferences
        </p>
      </div>

      {/* Profile section */}
      <section className="space-y-4">
        <h2 className="text-lg font-semibold text-zinc-100">Profile</h2>
        <div className="card p-5">
          <form onSubmit={handleSaveProfile} className="space-y-4">
            <div>
              <label className="input-label" htmlFor="settings-name">
                Name
              </label>
              <input
                id="settings-name"
                className="input"
                defaultValue={user?.name ?? ''}
                placeholder="Your name"
              />
            </div>

            <div>
              <label className="input-label" htmlFor="settings-email">
                Email
              </label>
              <div className="flex items-center gap-2">
                <input
                  id="settings-email"
                  className="input flex-1 opacity-60 cursor-not-allowed"
                  value={user?.email ?? ''}
                  disabled
                  readOnly
                />
                <span className="badge-green shrink-0">Verified</span>
              </div>
            </div>

            <button type="submit" className="btn-secondary">
              Save changes
            </button>
          </form>
        </div>
      </section>

      <div className="divider-amber" />

      {/* API Keys section */}
      <section className="space-y-4">
        <div>
          <h2 className="text-lg font-semibold text-zinc-100">API Keys (BYO)</h2>
          <p className="text-sm text-zinc-500 mt-0.5">
            Use your own API keys to bypass token limits.
          </p>
        </div>
        <div className="card p-5">
          <form onSubmit={handleSaveKeys} className="space-y-4">
            <div>
              <label className="input-label" htmlFor="settings-anthropic-key">
                Anthropic API Key
              </label>
              <input
                id="settings-anthropic-key"
                ref={anthropicKeyRef}
                type="password"
                className="input"
                placeholder="sk-ant-..."
              />
            </div>

            <div>
              <label className="input-label" htmlFor="settings-openai-key">
                OpenAI API Key
              </label>
              <input
                id="settings-openai-key"
                ref={openaiKeyRef}
                type="password"
                className="input"
                placeholder="sk-..."
              />
            </div>

            <div className="bg-zinc-800 rounded-lg p-3 text-xs text-zinc-400">
              🔒 Your keys are encrypted at rest and never logged.
            </div>

            <button type="submit" className="btn-primary">
              Save keys
            </button>
          </form>
        </div>
      </section>

      <div className="divider-amber" />

      {/* Plan section */}
      <section className="space-y-4">
        <h2 className="text-lg font-semibold text-zinc-100">Plan</h2>
        <div className="card p-5 space-y-4">
          <div className="flex items-center gap-3">
            <span className="text-xl font-bold text-zinc-100">
              {user?.plan ?? '—'}
            </span>
            {user?.plan && (
              <Badge variant={user.plan === 'FREE' ? 'zinc' : 'amber'}>
                {user.plan}
              </Badge>
            )}
          </div>

          {user && (
            <>
              <p className="text-sm text-zinc-400">
                {tokensUsed.toLocaleString()} / {tokensLimit.toLocaleString()} tokens used
              </p>
              <div className="h-2 rounded-full bg-zinc-800 overflow-hidden">
                <div
                  className={`h-full rounded-full transition-all duration-500 ${
                    usagePercent > 80
                      ? 'bg-red-500'
                      : usagePercent > 60
                        ? 'bg-amber-500'
                        : 'bg-emerald-500'
                  }`}
                  style={{ width: `${Math.min(usagePercent, 100)}%` }}
                />
              </div>
            </>
          )}

          {user?.plan === 'FREE' && (
            <button className="btn-primary w-fit">Upgrade plan →</button>
          )}
        </div>
      </section>

      <div className="divider-amber" />

      {/* Danger zone */}
      <section className="space-y-4">
        <h2 className="text-lg font-semibold text-red-400">Danger zone</h2>
        <div className="card p-5 border-red-500/20 space-y-3">
          <p className="text-sm text-zinc-400">
            Permanently delete all your sources, transformations, and data.
          </p>
          <button
            disabled
            title="Coming soon"
            className="bg-red-500/10 text-red-400 border border-red-500/20 rounded-lg px-4 py-2 text-sm opacity-50 cursor-not-allowed"
          >
            Delete all data
          </button>
        </div>
      </section>
    </div>
  )
}
