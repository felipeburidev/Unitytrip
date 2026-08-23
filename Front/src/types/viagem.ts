import type { Turno } from './catalogo'

export type ViagemStatus = 'PROGRAMADA' | 'EM_ANDAMENTO' | 'CONCLUIDA' | 'CANCELADA'

export type AtendimentoStatus = 'ALOCADO' | 'EMBARCADO' | 'FALTOU' | 'CANCELADO'

export interface Viagem {
  id: number
  codigoViagem: string
  dataViagem: string
  horarioId: number
  horarioDescricao?: string
  horarioSaida?: string
  turno?: Turno
  motoristaId: number
  motoristaNome?: string
  motoristaTelefone?: string
  veiculoId: number
  veiculoModelo?: string
  veiculoPlaca?: string
  localOrigemId: number
  localOrigemNome?: string
  pontoTratamentoDestinoId: number
  pontoTratamentoDestinoNome?: string
  vagasTotais: number
  vagasOcupadas?: number
  status: ViagemStatus | string
  criadoEm?: string
}

export interface ViagemCreatePayload {
  dataViagem: string
  horarioId: number
  motoristaId: number
  veiculoId: number
  localOrigemId: number
  pontoTratamentoDestinoId: number
}

export interface Atendimento {
  id: number
  viagemId: number
  pacienteId: number
  pacienteNome?: string
  pacienteTelefone?: string
  pacienteBairro?: string
  precisaAcompanhante?: boolean
  precisaCadeiraRodas?: boolean
  precisaMaca?: boolean
  codigoEmbarque?: string | null
  status: AtendimentoStatus | string
  valorCobradoEmpresa?: number | null
  valorRepasseMotorista?: number | null
  validadoEm?: string | null
  criadoEm?: string
}

export interface AlocarPacientePayload {
  pacienteId: number
}

export interface ValidarEmbarquePayload {
  codigo: string
}

export interface MotoristaGanhos {
  totalRepasses: number
  totalEmbarques?: number
  totalViagens?: number
}

