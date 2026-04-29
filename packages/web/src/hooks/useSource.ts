import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'

import api from '@/lib/api'
import type { Source } from '@/types'

export function useSource(id: string | undefined) {
  return useQuery<Source>({
    queryKey: ['source', id],
    queryFn: async () => {
      const res = await api.get<Source>(`/sources/${id}`)
      return res.data
    },
    enabled: !!id,
    refetchInterval: (query) => {
      const data = query.state.data
      if (!data) return false
      if (data.status === 'READY' || data.status === 'FAILED') return false
      return 2000
    },
  })
}

interface SourcesPage {
  data: Source[]
  total: number
  page: number
  limit: number
}

export function useSources(page = 1) {
  return useQuery<SourcesPage>({
    queryKey: ['sources', page],
    queryFn: async () => {
      const res = await api.get<SourcesPage>('/sources', {
        params: { page, limit: 20 },
      })
      return res.data
    },
  })
}

interface CreateSourcePayload {
  url?: string
  rawContent?: string
  type: string
  formats: string[]
  tone: string
}

export function useCreateSource() {
  const queryClient = useQueryClient()

  return useMutation<Source, Error, CreateSourcePayload>({
    mutationFn: async (payload) => {
      const res = await api.post<Source>('/sources', payload)
      return res.data
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['sources'] })
    },
  })
}

export function useDeleteSource() {
  const queryClient = useQueryClient()

  return useMutation<void, Error, string>({
    mutationFn: async (id) => {
      await api.delete(`/sources/${id}`)
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['sources'] })
    },
  })
}
