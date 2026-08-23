import { api } from './client'
import type { AuthResponse, LoginPayload } from '../types/auth'

export async function loginUsuario(payload: LoginPayload): Promise<AuthResponse> {
  const { data } = await api.post<AuthResponse>('/api/auth/login', payload)
  return data
}

export async function loginMotorista(payload: LoginPayload): Promise<AuthResponse> {
  try {
    const { data } = await api.post<AuthResponse>('/api/motoristas/auth/login', payload)
    return { ...data, tipo: 'MOTORISTA' }
  } catch (err: any) {
    if (err?.response?.status === 404) {
      try {
        const { data } = await api.post<AuthResponse>('/api/auth/login/motorista', payload)
        return { ...data, tipo: 'MOTORISTA' }
      } catch {
        const { data } = await api.post<AuthResponse>('/api/auth/login', payload)
        return { ...data, tipo: 'MOTORISTA' }
      }
    }
    throw err
  }
}
