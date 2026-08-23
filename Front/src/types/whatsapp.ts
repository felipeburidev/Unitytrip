export type WhatsappStatus = 'DESCONECTADO' | 'AGUARDANDO_QR' | 'CONECTADO'

export interface WhatsappQrResponse {
  status: WhatsappStatus
  qr?: string | null
  numero?: string | null
}

export interface CanalWhatsappInfo {
  empresaId: number
  empresaNome: string
  statusConexao: WhatsappStatus | string
  numeroConectado?: string | null
}

