import { api } from './client'
import type {
  Viagem,
  ViagemCreatePayload,
  Atendimento,
  AlocarPacientePayload,
  ValidarEmbarquePayload,
  MotoristaGanhos,
} from '../types/viagem'

export async function criarViagem(payload: ViagemCreatePayload): Promise<Viagem> {
  const { data } = await api.post<Viagem>('/api/viagens', payload)
  return data
}

export async function listarViagens(dataViagem?: string): Promise<Viagem[]> {
  const params = dataViagem ? { data: dataViagem } : {}
  const { data } = await api.get<Viagem[]>('/api/viagens', { params })
  return data
}

export async function buscarViagemPorId(id: number): Promise<Viagem> {
  const { data } = await api.get<Viagem>(`/api/viagens/${id}`)
  return data
}

export async function iniciarViagem(id: number): Promise<Viagem> {
  const { data } = await api.patch<Viagem>(`/api/viagens/${id}/iniciar`)
  return data
}

export async function finalizarViagem(id: number): Promise<Viagem> {
  const { data } = await api.patch<Viagem>(`/api/viagens/${id}/finalizar`)
  return data
}

export async function listarMinhasViagens(dataViagem?: string): Promise<Viagem[]> {
  const params = dataViagem ? { data: dataViagem } : {}
  const { data } = await api.get<Viagem[]>('/api/motoristas/me/viagens', { params })
  return data
}

export async function alocarPassageiro(viagemId: number, pacienteId: number): Promise<Atendimento> {
  const payload: AlocarPacientePayload = { pacienteId }
  const { data } = await api.post<Atendimento>(`/api/viagens/${viagemId}/passageiros`, payload)
  return data
}

export async function listarPassageirosViagem(viagemId: number): Promise<Atendimento[]> {
  const { data } = await api.get<Atendimento[]>(`/api/viagens/${viagemId}/passageiros`)
  return data
}

export async function validarEmbarque(
  viagemId: number,
  atendimentoId: number,
  codigo: string
): Promise<Atendimento> {
  const payload: ValidarEmbarquePayload = { codigo }
  const { data } = await api.patch<Atendimento>(
    `/api/viagens/${viagemId}/passageiros/${atendimentoId}/validar-embarque`,
    payload
  )
  return data
}

export async function marcarFalta(viagemId: number, atendimentoId: number): Promise<Atendimento> {
  const { data } = await api.patch<Atendimento>(
    `/api/viagens/${viagemId}/passageiros/${atendimentoId}/marcar-falta`
  )
  return data
}

export async function obterGanhosMotorista(): Promise<MotoristaGanhos> {
  const { data } = await api.get('/api/motoristas/me/ganhos')
  if (typeof data === 'number') {
    return { totalRepasses: data }
  }
  return data
}

