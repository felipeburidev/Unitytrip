import { api } from './client'
import type { WhatsappQrResponse, CanalWhatsappInfo } from '../types/whatsapp'

export async function consultarCanalWhatsapp(empresaId: number): Promise<CanalWhatsappInfo> {
  const { data } = await api.get<CanalWhatsappInfo>(`/api/empresas/${empresaId}/canal-whatsapp`)
  return data
}

export async function iniciarConexaoWhatsapp(empresaId: number): Promise<void> {
  await api.post(`/api/empresas/${empresaId}/canal-whatsapp/iniciar`)
}

export async function obterQrCodeWhatsapp(empresaId: number): Promise<WhatsappQrResponse> {
  const { data } = await api.get<WhatsappQrResponse>(`/api/empresas/${empresaId}/canal-whatsapp/qr`)
  return data
}

export async function encerrarConexaoWhatsapp(empresaId: number): Promise<void> {
  await api.post(`/api/empresas/${empresaId}/canal-whatsapp/encerrar`)
}

