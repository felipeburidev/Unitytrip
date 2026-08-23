import { api } from './client'
import type {
  Local,
  LocalCreatePayload,
  PontoTratamento,
  PontoTratamentoCreatePayload,
  Horario,
  HorarioCreatePayload,
  Veiculo,
  VeiculoCreatePayload,
} from '../types/catalogo'

export async function listarLocais(): Promise<Local[]> {
  const { data } = await api.get<Local[]>('/api/locais')
  return data
}

export async function criarLocal(payload: LocalCreatePayload): Promise<Local> {
  const { data } = await api.post<Local>('/api/locais', payload)
  return data
}

export async function listarPontosTratamento(): Promise<PontoTratamento[]> {
  const { data } = await api.get<PontoTratamento[]>('/api/pontos-tratamento')
  return data
}

export async function criarPontoTratamento(payload: PontoTratamentoCreatePayload): Promise<PontoTratamento> {
  const { data } = await api.post<PontoTratamento>('/api/pontos-tratamento', payload)
  return data
}

export async function listarHorarios(): Promise<Horario[]> {
  const { data } = await api.get<Horario[]>('/api/horarios')
  return data
}

export async function criarHorario(payload: HorarioCreatePayload): Promise<Horario> {
  const { data } = await api.post<Horario>('/api/horarios', payload)
  return data
}

export async function listarVeiculos(): Promise<Veiculo[]> {
  const { data } = await api.get<Veiculo[]>('/api/veiculos')
  return data
}

export async function criarVeiculo(payload: VeiculoCreatePayload): Promise<Veiculo> {
  const { data } = await api.post<Veiculo>('/api/veiculos', payload)
  return data
}

