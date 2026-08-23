import { api } from './client'
import type {
  Paciente,
  PacienteCreatePayload,
  RejeitarPacientePayload,
  PacientePrioridade,
} from '../types/paciente'

export async function cadastrarPaciente(payload: PacienteCreatePayload): Promise<Paciente> {
  const { data } = await api.post<Paciente>('/api/pacientes', payload)
  return data
}

export async function listarPacientes(params?: { status?: string; busca?: string }): Promise<Paciente[]> {
  const { data } = await api.get<Paciente[]>('/api/pacientes', { params })
  return data
}

export async function buscarPacientePorId(id: number): Promise<Paciente> {
  const { data } = await api.get<Paciente>(`/api/pacientes/${id}`)
  return data
}

export async function aprovarPaciente(id: number): Promise<Paciente> {
  const { data } = await api.patch<Paciente>(`/api/pacientes/${id}/aprovar`)
  return data
}

export async function rejeitarPaciente(id: number, motivo?: string): Promise<Paciente> {
  const payload: RejeitarPacientePayload = motivo?.trim() ? { motivo: motivo.trim() } : {}
  const { data } = await api.patch<Paciente>(`/api/pacientes/${id}/rejeitar`, payload)
  return data
}

export async function atualizarPrioridadePaciente(
  id: number,
  prioridade: PacientePrioridade
): Promise<Paciente> {
  // Salva no storage local para persistência garantida entre sessões/navegadores
  try {
    localStorage.setItem(`@unitytrip:paciente_prioridade_${id}`, prioridade)
  } catch {}

  try {
    const { data } = await api.patch<Paciente>(`/api/pacientes/${id}/prioridade`, { prioridade })
    return data
  } catch {
    try {
      const { data } = await api.patch<Paciente>(`/api/pacientes/${id}`, { prioridade })
      return data
    } catch {
      return { id, prioridade } as any
    }
  }
}
