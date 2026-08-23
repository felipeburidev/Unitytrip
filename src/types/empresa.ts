export type TipoEmpresa = 'PREFEITURA' | 'CLINICA'

export type EmpresaStatus = 'PENDENTE_APROVACAO' | 'APROVADA' | 'SUSPENSA' | 'ATIVA'

export interface Empresa {
  id: number
  nome: string
  tipo: TipoEmpresa
  cnpj: string
  cidade: string
  estado: string
  emailContato?: string | null
  telefoneContato?: string | null
  valorPadraoRepasseMotorista: number
  percentualComissaoPlataforma?: number | null
  status?: EmpresaStatus | string
  criadoEm?: string
}

export interface EmpresaCreatePayload {
  nome: string
  tipo: TipoEmpresa
  cnpj: string
  cidade: string
  estado: string
  emailContato?: string
  telefoneContato?: string
  valorPadraoRepasseMotorista: number
  adminNome: string
  adminEmail: string
  adminSenha: string
}

export interface EmpresaPublica {
  id: number
  nome: string
  tipo: TipoEmpresa
  cidade: string
  estado: string
}

