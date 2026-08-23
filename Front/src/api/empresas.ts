import { api } from './client'
import type { Empresa, EmpresaCreatePayload, EmpresaPublica } from '../types/empresa'

export async function cadastrarEmpresa(payload: EmpresaCreatePayload): Promise<Empresa> {
  const { data } = await api.post<Empresa>('/api/empresas', payload)
  return data
}

export async function listarEmpresas(): Promise<Empresa[]> {
  const { data } = await api.get<Empresa[]>('/api/empresas')
  return data
}

export async function buscarEmpresaPorId(id: number): Promise<Empresa> {
  const { data } = await api.get<Empresa>(`/api/empresas/${id}`)
  return data
}

export async function aprovarEmpresa(id: number): Promise<Empresa> {
  const { data } = await api.patch<Empresa>(`/api/empresas/${id}/aprovar`)
  return data
}

export async function suspenderEmpresa(id: number): Promise<Empresa> {
  const { data } = await api.patch<Empresa>(`/api/empresas/${id}/suspender`)
  return data
}

export async function listarEmpresasPublicas(): Promise<EmpresaPublica[]> {
  const { data } = await api.get<EmpresaPublica[]>('/api/empresas/publicas')
  return data
}

