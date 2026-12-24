import { createContext, useContext, useEffect, useState, type ReactNode } from 'react'
import type { Role, User } from '../types'
import { api, getApiToken, setApiToken } from '../services/api'

interface AuthContextType {
  user: User | null
  role: Role
  token: string | null
  isAuthenticated: boolean
  isLoading: boolean
  login: (email: string, role?: Role, name?: string, password?: string) => Promise<void>
  register: (name: string, email: string, password: string, role?: Role) => Promise<void>
  switchRole: (newRole: Role) => Promise<void>
  logout: () => void
  refreshUser: () => Promise<void>
}

const AuthContext = createContext<AuthContextType | undefined>(undefined)

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<User | null>(null)
  const [role, setRole] = useState<Role>(() => (localStorage.getItem('commutex.role') as Role) || 'passenger')
  const [token, setTokenState] = useState<string | null>(getApiToken())
  const [isLoading, setIsLoading] = useState(true)

  const refreshUser = async () => {
    try {
      const currentToken = getApiToken()
      if (!currentToken) {
        // Automatically establish demo session
        const demo = await api.demoSession(role)
        setUser(demo.user)
        setTokenState(demo.token)
        setRole(demo.user.role)
        localStorage.setItem('commutex.role', demo.user.role)
        return
      }
      const data = await api.getCurrentUser()
      if (data.success && data.user) {
        setUser(data.user)
        setRole(data.user.role)
        localStorage.setItem('commutex.role', data.user.role)
      }
    } catch {
      // Fallback: create fresh demo session
      try {
        const demo = await api.demoSession(role)
        setUser(demo.user)
        setTokenState(demo.token)
        setRole(demo.user.role)
        localStorage.setItem('commutex.role', demo.user.role)
      } catch {
        setUser({
          id: 'demo-user',
          name: 'Aarav Nair',
          email: 'demo@commutex.io',
          role,
        })
      }
    } finally {
      setIsLoading(false)
    }
  }

  useEffect(() => {
    void refreshUser()
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  const login = async (email: string, targetRole: Role = 'passenger', name?: string, password?: string) => {
    setIsLoading(true)
    try {
      const res = await api.login(email, targetRole, name, password)
      setUser(res.user)
      setRole(res.user.role)
      setTokenState(res.token)
      localStorage.setItem('commutex.role', res.user.role)
    } finally {
      setIsLoading(false)
    }
  }

  const register = async (name: string, email: string, password: string, targetRole: Role = 'passenger') => {
    setIsLoading(true)
    try {
      const health = await api.getHealth().catch(() => ({ mode: 'simulation' }))
      if (health.mode === 'connected') {
        const res = await api.register(name, email, password, targetRole)
        setUser(res.user)
        setRole(res.user.role)
        setTokenState(res.token)
        localStorage.setItem('commutex.role', res.user.role)
      } else {
        const res = await api.login(email, targetRole, name, password)
        setUser(res.user)
        setRole(res.user.role)
        setTokenState(res.token)
        localStorage.setItem('commutex.role', res.user.role)
      }
    } finally {
      setIsLoading(false)
    }
  }

  const switchRole = async (newRole: Role) => {
    setIsLoading(true)
    try {
      const demo = await api.demoSession(newRole)
      setUser(demo.user)
      setRole(newRole)
      setTokenState(demo.token)
      localStorage.setItem('commutex.role', newRole)
    } catch {
      setRole(newRole)
      localStorage.setItem('commutex.role', newRole)
      if (user) {
        setUser({ ...user, role: newRole })
      }
    } finally {
      setIsLoading(false)
    }
  }

  const logout = () => {
    setApiToken(null)
    setTokenState(null)
    setUser(null)
    localStorage.removeItem('commutex.role')
    void refreshUser()
  }

  return (
    <AuthContext.Provider
      value={{
        user,
        role,
        token,
        isAuthenticated: !!user,
        isLoading,
        login,
        register,
        switchRole,
        logout,
        refreshUser,
      }}
    >
      {children}
    </AuthContext.Provider>
  )
}

export function useAuth(): AuthContextType {
  const context = useContext(AuthContext)
  if (!context) {
    throw new Error('useAuth must be used within an AuthProvider')
  }
  return context
}
