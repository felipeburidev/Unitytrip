export type TipoUnidadeSaude =
  | 'HOSPITAL_GERAL'
  | 'HEMODIALISE'
  | 'ONCOLOGIA'
  | 'POLICLINICA_REGIONAL'
  | 'REABILITACAO'
  | 'OUTRO'

export type Turno = 'MATUTINO' | 'VESPERTINO' | 'NOTURNO'

export type TipoVeiculo =
  | 'CARRO_PASSEIO'
  | 'VAN'
  | 'MICRO_ONIBUS'
  | 'ONIBUS'
  | 'AMBULANCIA_ELETIVA'

export interface Local {
  id: number
  nome: string
  endereco?: string | null
  bairro?: string | null
  cidade?: string | null
  pontoReferencia?: string | null
  criadoEm?: string
}

export interface LocalCreatePayload {
  nome: string
  endereco?: string
  bairro?: string
  cidade?: string
  pontoReferencia?: string
}

export interface PontoTratamento {
  id: number
  nome: string
  tipoUnidade: TipoUnidadeSaude
  endereco?: string | null
  cidade?: string | null
  telefone?: string | null
  criadoEm?: string
}

export interface PontoTratamentoCreatePayload {
  nome: string
  tipoUnidade: TipoUnidadeSaude
  endereco?: string
  cidade?: string
  telefone?: string
}

export interface Horario {
  id: number
  descricao?: string | null
  horarioSaida: string
  turno: Turno
  criadoEm?: string
}

export interface HorarioCreatePayload {
  descricao?: string
  horarioSaida: string
  turno: Turno
}

export interface Veiculo {
  id: number
  motoristaId?: number | null
  motoristaNome?: string | null
  modelo: string
  placa: string
  capacidadePassageiros: number
  tipoVeiculo: TipoVeiculo
  acessibilidade?: boolean
  criadoEm?: string
}

export interface VeiculoCreatePayload {
  modelo: string
  placa: string
  capacidadePassageiros: number
  tipoVeiculo: TipoVeiculo
  acessibilidade?: boolean
}

