import { z } from 'zod'

export const createSourceSchema = z.object({
  type: z.enum(['YOUTUBE', 'ARTICLE', 'TWITTER', 'TEXT']),
  url: z.string().url().optional(),
  rawContent: z.string().max(50000).optional(),
  tone: z
    .enum(['PROFESSIONAL', 'CASUAL', 'TECHNICAL', 'STORYTELLING'])
    .default('PROFESSIONAL'),
  formats: z
    .array(z.enum(['LINKEDIN', 'TWITTER', 'NEWSLETTER', 'CAROUSEL', 'SUMMARY']))
    .min(1),
})

export const paginationSchema = z.object({
  page: z.coerce.number().int().positive().default(1),
  limit: z.coerce.number().int().positive().max(100).default(20),
})

export type CreateSourceInput = z.infer<typeof createSourceSchema>
export type PaginationInput = z.infer<typeof paginationSchema>
