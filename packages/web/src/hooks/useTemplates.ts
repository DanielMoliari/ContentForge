import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'

import api from '@/lib/api'
import type { TransformationFormat, Tone } from '@/types'

export interface Template {
  id: string
  name: string
  format: TransformationFormat
  tone: Tone
  systemPrompt?: string
  createdAt: string
}

interface CreateTemplatePayload {
  name: string
  format: TransformationFormat
  tone: Tone
  systemPrompt?: string
}

export function useTemplates() {
  return useQuery<Template[]>({
    queryKey: ['templates'],
    queryFn: async () => {
      const res = await api.get<{ data: Template[] }>('/templates')
      return res.data.data
    },
  })
}

export function useCreateTemplate() {
  const queryClient = useQueryClient()

  return useMutation<Template, Error, CreateTemplatePayload>({
    mutationFn: async (payload) => {
      const res = await api.post<Template>('/templates', payload)
      return res.data
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['templates'] })
    },
  })
}

export function useDeleteTemplate() {
  const queryClient = useQueryClient()

  return useMutation<void, Error, string>({
    mutationFn: async (id) => {
      await api.delete(`/templates/${id}`)
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['templates'] })
    },
  })
}
