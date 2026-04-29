import { useQuery } from '@tanstack/react-query'

import api from '@/lib/api'
import type { Plan } from '@/types'

interface BillingLog {
  id: string
  action: string
  tokensUsed: number
  createdAt: string
}

interface BillingUsage {
  tokensUsed: number
  tokensLimit: number
  tokensRemaining: number
  usagePercent: number
  plan: Plan
  recentLogs: BillingLog[]
}

export function useBilling() {
  return useQuery<BillingUsage>({
    queryKey: ['billing'],
    queryFn: async () => {
      const res = await api.get<BillingUsage>('/billing/usage')
      return res.data
    },
    staleTime: 30000,
  })
}
