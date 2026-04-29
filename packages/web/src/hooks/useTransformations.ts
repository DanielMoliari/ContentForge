import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'

import api from '@/lib/api'
import type { Transformation } from '@/types'

export function useTransformation(id: string | undefined) {
  return useQuery<Transformation>({
    queryKey: ['transformation', id],
    queryFn: async () => {
      const res = await api.get<Transformation>(`/transformations/${id}`)
      return res.data
    },
    enabled: !!id,
  })
}

interface UpdateTransformationPayload {
  id: string
  content: string
}

export function useUpdateTransformation() {
  const queryClient = useQueryClient()

  return useMutation<Transformation, Error, UpdateTransformationPayload>({
    mutationFn: async ({ id, content }) => {
      const res = await api.patch<Transformation>(`/transformations/${id}`, {
        content,
      })
      return res.data
    },
    onSuccess: (data) => {
      queryClient.setQueryData(['transformation', data.id], data)
      queryClient.invalidateQueries({ queryKey: ['source', data.sourceId] })
    },
  })
}

export function useRegenerateTransformation() {
  const queryClient = useQueryClient()

  return useMutation<Transformation, Error, string>({
    mutationFn: async (id) => {
      const res = await api.post<Transformation>(
        `/transformations/${id}/regenerate`,
      )
      return res.data
    },
    onSuccess: (data) => {
      queryClient.setQueryData(['transformation', data.id], data)
      queryClient.invalidateQueries({ queryKey: ['source', data.sourceId] })
    },
  })
}
