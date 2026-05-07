# Testing Patterns

**Analysis Date:** 2026-05-07

## Test Framework Status

**Current State:** No automated testing framework configured

**Test Runner:** Not installed
- No Jest, Vitest, Mocha, or similar in `packages/api/package.json`
- No test scripts in either `packages/api` or `packages/web`

**Code Coverage:** Not tracked

This is a greenfield testing opportunity. Below documents testing patterns that should be implemented and test structure for future phases.

## Recommended Test Stack

**Framework:** Vitest (modern, TypeScript-first, compatible with TypeScript 5.4 strict mode)

**Assertion Library:** `@vitest/ui` for visual feedback

**Setup:**
```bash
pnpm add -D vitest @vitest/ui
```

**Configuration for packages/api:**
```typescript
// vitest.config.ts
import { defineConfig } from 'vitest/config'

export default defineConfig({
  test: {
    globals: true,
    environment: 'node',
    setupFiles: [],
    include: ['src/**/*.test.ts'],
  },
})
```

**Configuration for packages/web:**
```typescript
// vitest.config.ts
import { defineConfig } from 'vitest/config'
import react from '@vitejs/plugin-react'

export default defineConfig({
  plugins: [react()],
  test: {
    globals: true,
    environment: 'jsdom',
    include: ['src/**/*.test.tsx'],
  },
})
```

## Test File Organization

**Location:** Co-located with source code

**Pattern:**
- Test files placed alongside source files
- Naming: `*.test.ts` or `*.test.tsx` (not `.spec.`)

**Structure:**
```
packages/api/src/
├── routes/
│   ├── auth.ts
│   ├── auth.test.ts          # Tests for auth routes
│   ├── sources.ts
│   └── sources.test.ts
├── services/
│   ├── llm/
│   │   ├── LLMService.ts
│   │   ├── LLMService.test.ts
│   │   ├── GroqProvider.ts
│   │   └── GroqProvider.test.ts
│   └── extraction/
│       ├── ExtractorFactory.ts
│       └── ExtractorFactory.test.ts
└── lib/
    ├── crypto.ts
    └── crypto.test.ts

packages/web/src/
├── components/
│   ├── ui/
│   │   ├── Spinner.tsx
│   │   └── Spinner.test.tsx
│   └── layout/
│       ├── AppLayout.tsx
│       └── AppLayout.test.tsx
├── hooks/
│   ├── useAuth.ts
│   └── useAuth.test.ts
└── stores/
    ├── toastStore.ts
    └── toastStore.test.ts
```

## Test Structure

**Test Suite Organization:**

All tests use Vitest's global API (`describe`, `it`, `expect`, `beforeEach`, `afterEach`).

**API Route Test Example (`packages/api/src/routes/auth.test.ts`):**
```typescript
import { describe, it, expect, beforeEach, vi } from 'vitest'
import { buildServer } from '../../server'
import type { FastifyInstance } from 'fastify'
import prisma from '../../lib/prisma'

// Mock prisma
vi.mock('../../lib/prisma', () => ({
  default: {
    user: {
      findUnique: vi.fn(),
      create: vi.fn(),
    },
  },
}))

describe('POST /api/auth/register', () => {
  let app: FastifyInstance

  beforeEach(async () => {
    app = await buildServer()
  })

  afterEach(async () => {
    await app.close()
  })

  it('should register a new user with valid input', async () => {
    const mockUser = {
      id: 'user-1',
      email: 'test@example.com',
      name: 'Test User',
      plan: 'FREE',
      tokensUsed: 0,
      tokensLimit: 1000,
    }

    vi.mocked(prisma.user.findUnique).mockResolvedValueOnce(null)
    vi.mocked(prisma.user.create).mockResolvedValueOnce(mockUser)

    const response = await app.inject({
      method: 'POST',
      url: '/api/auth/register',
      payload: {
        name: 'Test User',
        email: 'test@example.com',
        password: 'ValidPass123!',
      },
    })

    expect(response.statusCode).toBe(201)
    expect(response.json().user.email).toBe('test@example.com')
    expect(response.json()).toHaveProperty('token')
  })

  it('should reject registration with invalid email', async () => {
    const response = await app.inject({
      method: 'POST',
      url: '/api/auth/register',
      payload: {
        name: 'Test User',
        email: 'not-an-email',
        password: 'ValidPass123!',
      },
    })

    expect(response.statusCode).toBe(400)
    expect(response.json().error).toContain('email')
  })

  it('should return 400 if email already exists', async () => {
    vi.mocked(prisma.user.findUnique).mockResolvedValueOnce({
      id: 'existing-user',
    })

    const response = await app.inject({
      method: 'POST',
      url: '/api/auth/register',
      payload: {
        name: 'Test User',
        email: 'test@example.com',
        password: 'ValidPass123!',
      },
    })

    expect(response.statusCode).toBe(400)
    expect(response.json().error).toContain('Email already in use')
  })
})
```

**Service Test Example (`packages/api/src/services/llm/LLMService.test.ts`):**
```typescript
import { describe, it, expect, beforeEach, vi } from 'vitest'
import { LLMService, getLLMService } from './LLMService'
import type { LLMRequest } from './types'

vi.mock('./GroqProvider')
vi.mock('./GeminiProvider')

describe('LLMService', () => {
  beforeEach(() => {
    vi.clearAllMocks()
    process.env['LLM_PRIMARY'] = 'groq'
    process.env['LLM_FALLBACK'] = 'gemini'
  })

  it('should use primary provider on success', async () => {
    const service = new LLMService()

    const request: LLMRequest = {
      messages: [{ role: 'user', content: 'Hello' }],
      maxTokens: 100,
    }

    const response = await service.generate(request)

    expect(response.provider).toBe('groq')
  })

  it('should fallback to gemini on rate limit error', async () => {
    const service = new LLMService()
    const primaryMock = vi.mocked(service['primary'])

    primaryMock.generate.mockRejectedValueOnce(new Error('Rate limit exceeded'))

    const request: LLMRequest = {
      messages: [{ role: 'user', content: 'Hello' }],
    }

    const response = await service.generate(request)

    expect(response.provider).toBe('gemini')
    expect(primaryMock.generate).toHaveBeenCalled()
  })

  it('should rethrow non-retriable errors', async () => {
    const service = new LLMService()
    const error = new Error('Invalid API key')

    vi.mocked(service['primary']).generate.mockRejectedValueOnce(error)

    const request: LLMRequest = {
      messages: [{ role: 'user', content: 'Hello' }],
    }

    await expect(service.generate(request)).rejects.toThrow('Invalid API key')
  })
})

describe('getLLMService', () => {
  it('should return same instance on multiple calls', () => {
    const instance1 = getLLMService()
    const instance2 = getLLMService()

    expect(instance1).toBe(instance2)
  })
})
```

**Crypto Utility Test Example (`packages/api/src/lib/crypto.test.ts`):**
```typescript
import { describe, it, expect } from 'vitest'
import { hashPassword, verifyPassword } from './crypto'

describe('hashPassword', () => {
  it('should hash password with unique salt each time', async () => {
    const password = 'TestPassword123!'

    const hash1 = await hashPassword(password)
    const hash2 = await hashPassword(password)

    expect(hash1).not.toBe(hash2)
  })

  it('should produce hash with salt:key format', async () => {
    const password = 'TestPassword123!'
    const hash = await hashPassword(password)

    expect(hash).toMatch(/^[a-f0-9]{32}:[a-f0-9]{128}$/)
  })
})

describe('verifyPassword', () => {
  it('should verify correct password', async () => {
    const password = 'TestPassword123!'
    const hash = await hashPassword(password)

    const isValid = await verifyPassword(password, hash)

    expect(isValid).toBe(true)
  })

  it('should reject incorrect password', async () => {
    const hash = await hashPassword('CorrectPassword123!')

    const isValid = await verifyPassword('WrongPassword123!', hash)

    expect(isValid).toBe(false)
  })

  it('should handle malformed hash gracefully', async () => {
    const isValid = await verifyPassword('AnyPassword', 'malformed')

    expect(isValid).toBe(false)
  })
})
```

**React Hook Test Example (`packages/web/src/hooks/useAuth.test.ts`):**
```typescript
import { describe, it, expect, beforeEach, vi } from 'vitest'
import { renderHook, act, waitFor } from '@testing-library/react'
import { useAuth } from './useAuth'
import api from '../lib/api'

vi.mock('../lib/api')
vi.mock('../lib/auth', () => ({
  isAuthenticated: vi.fn(() => false),
  getUser: vi.fn(),
  setToken: vi.fn(),
  setUser: vi.fn(),
  removeToken: vi.fn(),
  removeUser: vi.fn(),
}))

describe('useAuth', () => {
  beforeEach(() => {
    vi.clearAllMocks()
  })

  it('should initialize with no user', () => {
    const { result } = renderHook(() => useAuth())

    expect(result.current.user).toBeNull()
    expect(result.current.isLoading).toBe(false)
  })

  it('should handle successful login', async () => {
    const mockUser = {
      id: 'user-1',
      email: 'test@example.com',
      name: 'Test User',
      plan: 'FREE' as const,
      tokensUsed: 0,
      tokensLimit: 1000,
      createdAt: new Date().toISOString(),
    }

    vi.mocked(api.post).mockResolvedValueOnce({
      data: { token: 'token-123', user: mockUser },
    })

    const { result } = renderHook(() => useAuth())

    await act(async () => {
      await result.current.login('test@example.com', 'password123')
    })

    await waitFor(() => {
      expect(result.current.user).toEqual(mockUser)
      expect(result.current.isLoading).toBe(false)
    })
  })

  it('should set isLoading during login', async () => {
    vi.mocked(api.post).mockImplementationOnce(
      () => new Promise((resolve) => setTimeout(() => resolve({
        data: { token: 'token-123', user: {} },
      }), 100))
    )

    const { result } = renderHook(() => useAuth())

    act(() => {
      result.current.login('test@example.com', 'password123')
    })

    expect(result.current.isLoading).toBe(true)

    await waitFor(() => {
      expect(result.current.isLoading).toBe(false)
    })
  })
})
```

**React Component Test Example (`packages/web/src/components/ui/Spinner.test.tsx`):**
```typescript
import { describe, it, expect } from 'vitest'
import { render, screen } from '@testing-library/react'
import { Spinner } from './Spinner'

describe('Spinner', () => {
  it('should render with default size', () => {
    render(<Spinner />)

    const svg = screen.getByRole('status')
    expect(svg).toHaveClass('w-6', 'h-6')
  })

  it('should render with custom size', () => {
    render(<Spinner size="lg" />)

    const svg = screen.getByRole('status')
    expect(svg).toHaveClass('w-8', 'h-8')
  })

  it('should apply custom className', () => {
    render(<Spinner className="custom-class" />)

    const svg = screen.getByRole('status')
    expect(svg).toHaveClass('custom-class')
  })

  it('should have accessible attributes', () => {
    render(<Spinner />)

    const svg = screen.getByRole('status')
    expect(svg).toHaveAttribute('aria-label', 'Loading')
  })
})
```

**Store Test Example (`packages/web/src/stores/toastStore.test.ts`):**
```typescript
import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest'
import { useToastStore } from './toastStore'

describe('useToastStore', () => {
  beforeEach(() => {
    vi.useFakeTimers()
  })

  afterEach(() => {
    vi.restoreAllMocks()
  })

  it('should initialize with empty toasts', () => {
    const { getState } = useToastStore

    expect(getState().toasts).toEqual([])
  })

  it('should add a toast with default type', () => {
    const { getState } = useToastStore

    act(() => {
      getState().add('Test message')
    })

    expect(getState().toasts).toHaveLength(1)
    expect(getState().toasts[0]).toMatchObject({
      message: 'Test message',
      type: 'info',
    })
  })

  it('should auto-remove toast after 4 seconds', () => {
    const { getState } = useToastStore
    const toastId = getState().toasts[0]?.id

    act(() => {
      getState().add('Auto remove test')
    })

    expect(getState().toasts).toHaveLength(1)

    vi.advanceTimersByTime(4000)

    expect(getState().toasts).toHaveLength(0)
  })

  it('should keep only last 3 toasts (newest)', () => {
    const { getState } = useToastStore

    act(() => {
      getState().add('Toast 1')
      getState().add('Toast 2')
      getState().add('Toast 3')
      getState().add('Toast 4')
    })

    const toasts = getState().toasts
    expect(toasts).toHaveLength(3)
    expect(toasts[toasts.length - 1].message).toBe('Toast 4')
  })

  it('should remove toast by id', () => {
    const { getState } = useToastStore

    act(() => {
      getState().add('Test message', 'success')
    })

    const toastId = getState().toasts[0]!.id

    act(() => {
      getState().remove(toastId)
    })

    expect(getState().toasts).toHaveLength(0)
  })
})
```

## Mocking

**Framework:** Vitest's `vi` module

**Patterns:**

1. **Module Mocking:**
   ```typescript
   vi.mock('../../lib/prisma', () => ({
     default: {
       user: { findUnique: vi.fn(), create: vi.fn() },
     },
   }))
   ```

2. **Function Mocking:**
   ```typescript
   const mockFn = vi.fn()
   const mockFn = vi.fn(() => 'return value')
   const mockFn = vi.fn().mockResolvedValue(data)
   const mockFn = vi.fn().mockRejectedValue(error)
   ```

3. **Implementation Mocking:**
   ```typescript
   vi.mocked(api.post).mockImplementationOnce(async () => ({
     data: { token: 'token-123', user: mockUser },
   }))
   ```

4. **Clear/Restore:**
   ```typescript
   beforeEach(() => {
     vi.clearAllMocks()
   })

   afterEach(() => {
     vi.restoreAllMocks()
   })
   ```

**What to Mock:**
- External API calls (prisma, redis, axios)
- Environment variables (process.env mocking via `beforeEach`)
- Date/Time (via `vi.useFakeTimers()`)
- File system operations
- Network requests

**What NOT to Mock:**
- Utility functions in same package (hash password, crypto)
- Pure business logic functions
- Type definitions and enums
- Internal service implementations (test full service layer)

## Fixtures and Factories

**Test Data Builders:**

Create factory functions in `__fixtures__` directories for reusable test data.

**Example fixture (`packages/api/src/__fixtures__/user.ts`):**
```typescript
import type { User } from '@prisma/client'

export function createMockUser(overrides?: Partial<User>): User {
  return {
    id: 'user-1',
    email: 'test@example.com',
    name: 'Test User',
    passwordHash: 'hashed-password',
    plan: 'FREE',
    tokensUsed: 0,
    tokensLimit: 1000,
    createdAt: new Date(),
    updatedAt: new Date(),
    ...overrides,
  }
}
```

**Location:** `packages/[api|web]/src/__fixtures__/[entity].ts`

**Usage:**
```typescript
const user = createMockUser({ plan: 'PRO' })
```

## Coverage

**Requirements:** Recommend 70%+ line coverage for critical paths

- Auth routes: 90%+
- Business logic (LLM service, extractors): 80%+
- UI components: 70%+
- Utilities: 85%+

**View Coverage:**
```bash
pnpm test --coverage
```

**Configuration (add to vitest.config.ts):**
```typescript
test: {
  coverage: {
    provider: 'v8',
    reporter: ['text', 'json', 'html'],
    exclude: [
      'node_modules/',
      'dist/',
      '**/*.test.ts',
      '**/__fixtures__/',
    ],
  },
}
```

## Test Types

**Unit Tests:**
- Scope: Single function or method
- Approach: Vitest with mocked dependencies
- Examples: `crypto.test.ts`, `toastStore.test.ts`, Spinner component
- Setup: Mock external calls, provide minimal fixtures

**Integration Tests:**
- Scope: Multiple services working together
- Approach: Real database (test container or in-memory), mocked external APIs
- Examples: Full extraction pipeline (analyzer + extractors), auth route with prisma
- Setup: Docker Compose or test database fixture

**E2E Tests:**
- Framework: Not configured (future consideration)
- Recommended: Playwright or Cypress for frontend
- Backend: Not needed (integration tests + API contracts sufficient)

## Async Testing

**Pattern for Promises:**
```typescript
it('should handle async login', async () => {
  const { result } = renderHook(() => useAuth())

  await act(async () => {
    await result.current.login('test@example.com', 'password')
  })

  expect(result.current.user).toBeDefined()
})
```

**Pattern for Timers:**
```typescript
it('should auto-dismiss toast', () => {
  vi.useFakeTimers()
  const { getState } = useToastStore

  act(() => {
    getState().add('Test')
  })

  vi.advanceTimersByTime(4000)

  expect(getState().toasts).toHaveLength(0)
  vi.restoreAllMocks()
})
```

**Pattern for BullMQ Jobs (future):**
```typescript
it('should process extraction job', async () => {
  const job = await extractionQueue.add('extract', { sourceId: 'test-1' })

  // Run extraction worker manually
  await extractionWorker.process(job)

  expect(job.progress()).toBe(100)
  expect(await job.isCompleted()).toBe(true)
})
```

## Error Testing

**Pattern for Expected Errors:**
```typescript
it('should reject on invalid credentials', async () => {
  vi.mocked(prisma.user.findUnique).mockResolvedValueOnce(null)

  const response = await app.inject({
    method: 'POST',
    url: '/api/auth/login',
    payload: { email: 'test@example.com', password: 'wrong' },
  })

  expect(response.statusCode).toBe(401)
  expect(response.json().error).toContain('Invalid')
})
```

**Pattern for Exception Throwing:**
```typescript
it('should throw on missing API key', () => {
  process.env['GROQ_API_KEY'] = ''

  expect(() => new GroqProvider('')).toThrow('GROQ_API_KEY not configured')
})
```

## Test Commands

**Scripts to add to package.json:**

For `packages/api`:
```json
{
  "test": "vitest",
  "test:ui": "vitest --ui",
  "test:run": "vitest run",
  "test:coverage": "vitest run --coverage"
}
```

For `packages/web`:
```json
{
  "test": "vitest",
  "test:ui": "vitest --ui",
  "test:run": "vitest run",
  "test:coverage": "vitest run --coverage"
}
```

Root `package.json`:
```json
{
  "test": "pnpm -r test",
  "test:ui": "pnpm -r test:ui",
  "test:coverage": "pnpm -r test:coverage"
}
```

---

*Testing analysis: 2026-05-07*

**Note:** ContentForge currently has no automated tests. This document prescribes the testing framework and patterns to implement going forward. Priority areas for testing: authentication, content extraction pipeline, and LLM provider fallback logic.
