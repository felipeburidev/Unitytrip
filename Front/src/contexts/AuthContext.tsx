import React, { createContext, useContext, useState, useEffect, useCallback } from 'react'
import type { CurrentUser, LoginPayload } from '../types/auth'
import { loginUsuario as apiLoginUsuario, loginMotorista as apiLoginMotorista } from '../api/auth'

interface AuthContextType {
  user: CurrentUser | null
  token: string | null
  isAuthenticated: boolean
  isLoading: boolean
  loginStaff: (payload: LoginPayload) => Promise<CurrentUser>
  loginDriver: (payload: LoginPayload) => Promise<CurrentUser>
  logout: () => void
}

const AuthContext = createContext<AuthContextType | undefined>(undefined)

const TOKEN_KEY = '@unitytrip:token'
const USER_KEY = '@unitytrip:user'

export const AuthProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [user, setUser] = useState<CurrentUser | null>(() => {
    try {
      const stored = localStorage.getItem(USER_KEY)
      return stored ? JSON.parse(stored) : null
    } catch {
      return null
    }
  })

  const [token, setToken] = useState<string | null>(() => {
    return localStorage.getItem(TOKEN_KEY) || null
  })

  const [isLoading, setIsLoading] = useState(true)

  const logout = useCallback(() => {
    localStorage.removeItem(TOKEN_KEY)
    localStorage.removeItem(USER_KEY)
    setUser(null)
    setToken(null)
  }, [])

  useEffect(() => {
    const handleUnauthorized = () => {
      logout()
    }

    window.addEventListener('unitytrip:unauthorized', handleUnauthorized)
    setIsLoading(false)

    return () => {
      window.removeEventListener('unitytrip:unauthorized', handleUnauthorized)
    }
  }, [logout])

  const saveAuthSession = (authData: CurrentUser) => {
    localStorage.setItem(TOKEN_KEY, authData.token)
    localStorage.setItem(USER_KEY, JSON.stringify(authData))
    setToken(authData.token)
    setUser(authData)
  }

  const loginStaff = async (payload: LoginPayload): Promise<CurrentUser> => {
    const data = await apiLoginUsuario(payload)
    const currentUser: CurrentUser = {
      token: data.token,
      tipo: data.tipo,
      id: data.id,
      nome: data.nome,
      perfil: data.perfil,
      empresaId: data.empresaId,
    }
    saveAuthSession(currentUser)
    return currentUser
  }

  const loginDriver = async (payload: LoginPayload): Promise<CurrentUser> => {
    const data = await apiLoginMotorista(payload)
    const currentUser: CurrentUser = {
      token: data.token,
      tipo: data.tipo,
      id: data.id,
      nome: data.nome,
      perfil: data.perfil,
      empresaId: data.empresaId,
    }
    saveAuthSession(currentUser)
    return currentUser
  }

  return (
    <AuthContext.Provider
      value={{
        user,
        token,
        isAuthenticated: !!token && !!user,
        isLoading,
        loginStaff,
        loginDriver,
        logout,
      }}
    >
      {children}
    </AuthContext.Provider>
  )
}

export function useAuth(): AuthContextType {
  const context = useContext(AuthContext)
  if (!context) {
    throw new Error('useAuth deve ser utilizado dentro de um AuthProvider')
  }
  return context
}

