import { api } from './client'
import type { Motorista, MotoristaCreatePayload } from '../types/motorista'
import type { Veiculo, VeiculoCreatePayload } from '../types/catalogo'

export async function cadastrarMotorista(payload: MotoristaCreatePayload): Promise<Motorista> {
  const { data } = await api.post<Motorista>('/api/motoristas', payload)
  return data
}

export async function listarMotoristas(): Promise<Motorista[]> {
  const { data } = await api.get<Motorista[]>('/api/motoristas')
  return data
}

export async function obterMeuPerfilMotorista(): Promise<Motorista> {
  const { data } = await api.get<Motorista>('/api/motoristas/me')
  return data
}

export async function aprovarMotorista(id: number): Promise<Motorista> {
  const { data } = await api.patch<Motorista>(`/api/motoristas/${id}/aprovar`)
  return data
}

export async function rejeitarMotorista(id: number): Promise<Motorista> {
  const { data } = await api.patch<Motorista>(`/api/motoristas/${id}/rejeitar`)
  return data
}

export async function cadastrarVeiculoMotorista(payload: VeiculoCreatePayload): Promise<Veiculo> {
  try {
    const { data } = await api.post<Veiculo>('/api/motoristas/me/veiculos', payload)
    return data
  } catch {
    const { data } = await api.post<Veiculo>('/api/veiculos', payload)
    return data
  }
}
