export type UserType = 'USUARIO' | 'MOTORISTA'

export type UserRole = 'SUPER_ADMIN' | 'ADMIN_EMPRESA' | 'OPERADOR' | 'REGULADOR'

export interface AuthResponse {
  token: string
  tipo: UserType
  id: number
  nome: string
  perfil: UserRole | null
  empresaId: number | null
}

export interface CurrentUser {
  token: string
  tipo: UserType
  id: number
  nome: string
  perfil: UserRole | null
  empresaId: number | null
}

export interface LoginPayload {
  email: string
  senha: string
}

