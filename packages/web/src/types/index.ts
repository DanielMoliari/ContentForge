export type Plan = 'FREE' | 'PRO' | 'TEAM'
export type SourceType = 'YOUTUBE' | 'ARTICLE' | 'TWITTER' | 'TEXT'
export type SourceStatus = 'PENDING' | 'EXTRACTING' | 'ANALYZING' | 'READY' | 'FAILED'
export type TransformationFormat = 'LINKEDIN' | 'TWITTER' | 'NEWSLETTER' | 'CAROUSEL' | 'SUMMARY'
export type TransformationStatus = 'QUEUED' | 'PROCESSING' | 'DONE' | 'FAILED'
export type Tone = 'PROFESSIONAL' | 'CASUAL' | 'TECHNICAL' | 'STORYTELLING'

export interface User {
  id: string
  email: string
  name: string
  plan: Plan
  tokensUsed: number
  tokensLimit: number
  createdAt: string
}

export interface Transformation {
  id: string
  sourceId: string
  format: TransformationFormat
  tone: Tone
  content?: string
  status: TransformationStatus
  tokensUsed: number
  createdAt: string
}

export interface Source {
  id: string
  userId: string
  type: SourceType
  url?: string
  rawContent?: string
  status: SourceStatus
  createdAt: string
  transformations?: Transformation[]
}

export interface ApiError {
  message: string
  code?: string
  statusCode: number
}
