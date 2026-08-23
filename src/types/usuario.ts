import type { UserRole } from './auth'

export interface Usuario {
  id: number
  nome: string
  email: string
  perfil: UserRole
  ativo?: boolean
  status?: string
  empresaId?: number | null
  empresaNome?: string | null
  criadoEm?: string
}

export interface UsuarioCreatePayload {
  nome: string
  email: string
  senha: string
  perfil: UserRole
  empresaId?: number
}

