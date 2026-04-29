import { useState } from 'react'

import api from '@/lib/api'
import {
  getUser,
  isAuthenticated,
  removeToken,
  removeUser,
  setToken,
  setUser,
} from '@/lib/auth'
import type { User } from '@/types'

interface AuthState {
  user: User | null
  isLoading: boolean
  login: (email: string, password: string) => Promise<void>
  register: (name: string, email: string, password: string) => Promise<void>
  logout: () => void
}

export function useAuth(): AuthState {
  const [user, setUserState] = useState<User | null>(() =>
    isAuthenticated() ? getUser() : null,
  )
  const [isLoading, setIsLoading] = useState(false)

  async function login(email: string, password: string): Promise<void> {
    setIsLoading(true)
    try {
      const response = await api.post<{ token: string; user: User }>(
        '/auth/login',
        { email, password },
      )
      setToken(response.data.token)
      setUser(response.data.user)
      setUserState(response.data.user)
    } finally {
      setIsLoading(false)
    }
  }

  async function register(
    name: string,
    email: string,
    password: string,
  ): Promise<void> {
    setIsLoading(true)
    try {
      const response = await api.post<{ token: string; user: User }>(
        '/auth/register',
        { name, email, password },
      )
      setToken(response.data.token)
      setUser(response.data.user)
      setUserState(response.data.user)
    } finally {
      setIsLoading(false)
    }
  }

  function logout(): void {
    removeToken()
    removeUser()
    setUserState(null)
    window.location.href = '/login'
  }

  return { user, isLoading, login, register, logout }
}
