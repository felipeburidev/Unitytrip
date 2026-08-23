export type PacienteStatus = 'PENDENTE_APROVACAO' | 'APROVADO' | 'REJEITADO' | 'BLOQUEADO'

export type PacientePrioridade = 'BAIXA' | 'MEDIA' | 'ALTA' | 'URGENTE'

export interface Paciente {
  id: number
  empresaId: number
  empresaNome?: string
  cidade?: string | null
  localidade?: string | null
  nomeCompleto: string
  telefoneWhatsapp: string
  cpfMascarado: string
  cartaoSus?: string | null
  dataNascimento?: string | null
  endereco?: string | null
  bairro?: string | null
  precisaAcompanhante: boolean
  precisaCadeiraRodas: boolean
  precisaMaca: boolean
  prioridade?: PacientePrioridade | string | null
  observacoesMedicas?: string | null
  status: PacienteStatus | string
  motivoRejeicao?: string | null
  criadoEm?: string
}

export interface PacienteCreatePayload {
  empresaId: number
  nomeCompleto: string
  telefoneWhatsapp: string
  cpf: string
  cartaoSus?: string
  dataNascimento?: string
  endereco?: string
  bairro?: string
  localidade?: string
  precisaAcompanhante?: boolean
  precisaCadeiraRodas?: boolean
  precisaMaca?: boolean
  prioridade?: PacientePrioridade | string
  observacoesMedicas?: string
}

export interface RejeitarPacientePayload {
  motivo?: string
}
