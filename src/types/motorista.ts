export type MotoristaStatus = 'PENDENTE_APROVACAO' | 'APROVADO' | 'REJEITADO' | 'SUSPENSO' | 'ATIVO'

export interface Motorista {
  id: number
  nome: string
  email: string
  cpfMascarado?: string
  cpf?: string
  cnh: string
  cnhCategoria: string
  cnhValidade: string
  telefone: string
  chavePix?: string | null
  status: MotoristaStatus | string
  criadoEm?: string
  veiculoPadraoId?: number | null
}

export interface MotoristaCreatePayload {
  nome: string
  email: string
  senha: string
  cpf: string
  cnh: string
  cnhCategoria: string
  cnhValidade: string
  telefone: string
  chavePix?: string
}

