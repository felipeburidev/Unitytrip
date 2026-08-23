import { api } from './client'
import type { Usuario, UsuarioCreatePayload } from '../types/usuario'

export async function listarUsuarios(): Promise<Usuario[]> {
  const { data } = await api.get<Usuario[]>('/api/usuarios')
  return data
}

export async function criarUsuario(payload: UsuarioCreatePayload): Promise<Usuario> {
  const { data } = await api.post<Usuario>('/api/usuarios', payload)
  return data
}

export async function obterMeuPerfilUsuario(): Promise<Usuario> {
  const { data } = await api.get<Usuario>('/api/usuarios/me')
  return data
}

