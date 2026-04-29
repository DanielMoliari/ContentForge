import { useBilling } from '@/hooks/useBilling'
import { Badge } from '@/components/ui/Badge'

function SkeletonGrid() {
  return (
    <div className="grid grid-cols-3 gap-4">
      {[0, 1, 2].map((i) => (
        <div key={i} className="card p-5 space-y-3">
          <div className="skeleton h-8 w-24 rounded" />
          <div className="skeleton h-4 w-32 rounded" />
          <div className="skeleton h-2 w-full rounded-full" />
        </div>
      ))}
    </div>
  )
}

function SkeletonTable() {
  return (
    <div className="space-y-2">
      {[0, 1, 2, 3, 4].map((i) => (
        <div key={i} className="skeleton h-4 w-full rounded" />
      ))}
    </div>
  )
}

export default function UsagePage() {
  const { data, isLoading, error } = useBilling()

  if (error) {
    return (
      <div className="card p-6 border-red-500/20 bg-red-500/5">
        <p className="text-red-400 text-sm font-medium">
          {error instanceof Error ? error.message : 'Failed to load billing data'}
        </p>
      </div>
    )
  }

  const usagePercent = data?.usagePercent ?? 0

  const progressColor =
    usagePercent > 80
      ? 'bg-red-500'
      : usagePercent > 60
        ? 'bg-amber-500'
        : 'bg-emerald-500'

  const remainingColor =
    (data?.tokensRemaining ?? 0) / Math.max(data?.tokensLimit ?? 1, 1) < 0.1
      ? 'text-red-400'
      : (data?.tokensRemaining ?? 0) / Math.max(data?.tokensLimit ?? 1, 1) < 0.2
        ? 'text-amber-400'
        : 'text-emerald-400'

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex items-center gap-3">
        <h1 className="text-2xl font-semibold text-zinc-100">Usage</h1>
        {data && <Badge variant="amber">{data.plan}</Badge>}
      </div>

      {isLoading ? (
        <SkeletonGrid />
      ) : data ? (
        <div className="grid grid-cols-3 gap-4">
          {/* Card 1 — Tokens Used */}
          <div className="card p-5 space-y-3">
            <div>
              <p className="text-3xl font-bold text-zinc-100">
                {data.tokensUsed.toLocaleString()}
              </p>
              <p className="text-sm text-zinc-500 mt-0.5">
                / {data.tokensLimit.toLocaleString()} tokens
              </p>
            </div>
            <div className="h-2 rounded-full bg-zinc-800 overflow-hidden">
              <div
                className={`h-full rounded-full transition-all duration-500 ${progressColor}`}
                style={{ width: `${Math.min(usagePercent, 100)}%` }}
              />
            </div>
            <p className="text-xs text-zinc-500">Tokens used</p>
          </div>

          {/* Card 2 — Tokens Remaining */}
          <div className="card p-5 space-y-3">
            <div>
              <p className={`text-3xl font-bold ${remainingColor}`}>
                {data.tokensRemaining.toLocaleString()}
              </p>
              <p className="text-sm text-zinc-500 mt-0.5">tokens remaining</p>
            </div>
            <div className="h-2 rounded-full bg-zinc-800 overflow-hidden">
              <div
                className="h-full rounded-full bg-zinc-700 transition-all duration-500"
                style={{
                  width: `${Math.max(0, 100 - Math.min(usagePercent, 100))}%`,
                }}
              />
            </div>
            <p className="text-xs text-zinc-500">
              {(100 - usagePercent).toFixed(1)}% remaining
            </p>
          </div>

          {/* Card 3 — Plan */}
          <div className="card p-5 space-y-3 flex flex-col">
            <div className="flex-1">
              <p className="text-3xl font-bold text-zinc-100">{data.plan}</p>
              <p className="text-sm text-zinc-500 mt-0.5">Current plan</p>
            </div>
            {data.plan === 'FREE' && (
              <button className="btn-primary text-sm w-full">Upgrade →</button>
            )}
          </div>
        </div>
      ) : null}

      <div className="divider-amber" />

      {/* Usage log */}
      <div className="space-y-4">
        <h2 className="text-base font-semibold text-zinc-100">Recent activity</h2>

        {isLoading ? (
          <SkeletonTable />
        ) : !data || data.recentLogs.length === 0 ? (
          <p className="text-sm text-zinc-500">No usage recorded yet.</p>
        ) : (
          <div className="card overflow-hidden">
            <table className="w-full text-sm">
              <thead>
                <tr className="border-b border-zinc-800 text-zinc-500 text-xs uppercase tracking-wider">
                  <th className="text-left px-4 py-3 font-medium">Date</th>
                  <th className="text-left px-4 py-3 font-medium">Action</th>
                  <th className="text-right px-4 py-3 font-medium">Tokens</th>
                  <th className="text-left px-4 py-3 font-medium">Model</th>
                </tr>
              </thead>
              <tbody>
                {data.recentLogs.map((log) => (
                  <tr
                    key={log.id}
                    className="border-b border-zinc-800/50 text-zinc-400 hover:bg-zinc-900/50 transition-colors"
                  >
                    <td className="px-4 py-3 text-zinc-500">
                      {new Date(log.createdAt).toLocaleDateString('en-US', {
                        month: 'short',
                        day: 'numeric',
                        hour: '2-digit',
                        minute: '2-digit',
                      })}
                    </td>
                    <td className="px-4 py-3">
                      <span className="font-mono text-xs text-zinc-300">
                        {log.action}
                      </span>
                    </td>
                    <td className="px-4 py-3 text-right tabular-nums">
                      {log.tokensUsed.toLocaleString()}
                    </td>
                    <td className="px-4 py-3">
                      <span className="text-zinc-500">
                        {'model' in log && typeof (log as { model?: string }).model === 'string'
                          ? (log as { model?: string }).model
                          : '—'}
                      </span>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* Tip card */}
      <div className="bg-amber-500/5 border border-amber-500/20 rounded-xl p-4">
        <p className="text-sm text-zinc-400">
          💡 Tip: Analysis uses ~500 tokens per source. Generation uses 500–1,200 tokens per format.
        </p>
      </div>
    </div>
  )
}
