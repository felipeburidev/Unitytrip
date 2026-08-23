import React, { useState, useEffect, useMemo } from 'react'
import { PageHeader } from '../../components/layout/PageHeader'
import { Card } from '../../components/ui/Card'
import { Input } from '../../components/ui/Input'
import { Button } from '../../components/ui/Button'
import { StatusBadge } from '../../components/feedback/StatusBadge'
import { ConfirmModal } from '../../components/feedback/ConfirmModal'
import { EmptyState } from '../../components/feedback/EmptyState'
import { Skeleton } from '../../components/ui/Skeleton'
import {
  Building2,
  Search,
  CheckCircle2,
  Ban,
  RefreshCw,
  AlertCircle,
  MapPin,
  Mail,
  Phone,
  Landmark,
  Hospital,
} from 'lucide-react'
import { listarEmpresas, aprovarEmpresa, suspenderEmpresa } from '../../api/empresas'
import { formatCNPJ, formatPhone } from '../../utils/formatters'
import { getErrorMessage } from '../../utils/errors'
import type { Empresa } from '../../types/empresa'
import { toast } from 'sonner'

export const EmpresasAdminPage: React.FC = () => {
  const [empresas, setEmpresas] = useState<Empresa[]>([])
  const [isLoading, setIsLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [searchQuery, setSearchQuery] = useState('')

  const [empresaToApprove, setEmpresaToApprove] = useState<Empresa | null>(null)
  const [empresaToSuspend, setEmpresaToSuspend] = useState<Empresa | null>(null)
  const [isActionLoading, setIsActionLoading] = useState(false)

  const loadEmpresas = async () => {
    setIsLoading(true)
    setError(null)
    try {
      const data = await listarEmpresas()
      setEmpresas(data || [])
    } catch (err) {
      setError(getErrorMessage(err, 'Não foi possível carregar as empresas cadastradas.'))
    } finally {
      setIsLoading(false)
    }
  }

  useEffect(() => {
    loadEmpresas()
  }, [])

  const filteredEmpresas = useMemo(() => {
    const q = searchQuery.toLowerCase().trim()
    if (!q) return empresas
    return empresas.filter(
      (e) =>
        e.nome.toLowerCase().includes(q) ||
        e.cidade.toLowerCase().includes(q) ||
        e.cnpj.includes(q)
    )
  }, [empresas, searchQuery])

  const prefeiturasCount = empresas.filter((e) => e.tipo === 'PREFEITURA').length
  const clinicasCount = empresas.filter((e) => e.tipo === 'CLINICA').length
  const pendentesCount = empresas.filter(
    (e) => e.status === 'PENDENTE_APROVACAO' || e.status === 'PENDENTE'
  ).length

  const handleApprove = async () => {
    if (!empresaToApprove) return
    setIsActionLoading(true)
    try {
      const updated = await aprovarEmpresa(empresaToApprove.id)
      setEmpresas((prev) =>
        prev.map((e) => (e.id === updated.id ? { ...e, status: 'APROVADA' } : e))
      )
      toast.success('Empresa aprovada com sucesso.')
      setEmpresaToApprove(null)
    } catch (err) {
      toast.error(getErrorMessage(err, 'Erro ao aprovar empresa.'))
    } finally {
      setIsActionLoading(false)
    }
  }

  const handleSuspend = async () => {
    if (!empresaToSuspend) return
    setIsActionLoading(true)
    try {
      const updated = await suspenderEmpresa(empresaToSuspend.id)
      setEmpresas((prev) =>
        prev.map((e) => (e.id === updated.id ? { ...e, status: 'SUSPENSA' } : e))
      )
      toast.success('Empresa suspensa.')
      setEmpresaToSuspend(null)
    } catch (err) {
      toast.error(getErrorMessage(err, 'Erro ao suspender empresa.'))
    } finally {
      setIsActionLoading(false)
    }
  }

  return (
    <div className="space-y-6">
      <PageHeader
        title="Gestão de Empresas & Prefeituras"
        subtitle="Administração global de tenants cadastrados no ecossistema UnityTrip."
        badge={
          <span className="text-xs font-bold px-2.5 py-0.5 rounded-full bg-purple-100 text-purple-800">
            {empresas.length} Organizações
          </span>
        }
        actions={
          <Button
            variant="outline"
            size="sm"
            onClick={loadEmpresas}
            isLoading={isLoading}
            leftIcon={<RefreshCw className="w-3.5 h-3.5" />}
          >
            Atualizar
          </Button>
        }
      />

      {error && (
        <div className="p-4 rounded-xl bg-rose-50 border border-rose-200 text-rose-800 text-xs flex items-center gap-3">
          <AlertCircle className="w-5 h-5 text-rose-600 shrink-0" />
          <span>{error}</span>
        </div>
      )}

      {/* Metrics Header */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <div className="p-4 rounded-2xl bg-white border border-slate-200/80 shadow-2xs flex items-center gap-4">
          <div className="w-12 h-12 rounded-xl bg-sky-50 text-sky-600 flex items-center justify-center shrink-0 border border-sky-100">
            <Landmark className="w-6 h-6" />
          </div>
          <div>
            <p className="text-xs font-bold text-slate-400 uppercase">Prefeituras / Secretarias</p>
            <p className="text-2xl font-black text-slate-900">{prefeiturasCount}</p>
          </div>
        </div>

        <div className="p-4 rounded-2xl bg-white border border-slate-200/80 shadow-2xs flex items-center gap-4">
          <div className="w-12 h-12 rounded-xl bg-teal-50 text-teal-600 flex items-center justify-center shrink-0 border border-teal-100">
            <Hospital className="w-6 h-6" />
          </div>
          <div>
            <p className="text-xs font-bold text-slate-400 uppercase">Clínicas Especializadas</p>
            <p className="text-2xl font-black text-slate-900">{clinicasCount}</p>
          </div>
        </div>

        <div className="p-4 rounded-2xl bg-white border border-slate-200/80 shadow-2xs flex items-center gap-4">
          <div className="w-12 h-12 rounded-xl bg-amber-50 text-amber-600 flex items-center justify-center shrink-0 border border-amber-100">
            <AlertCircle className="w-6 h-6" />
          </div>
          <div>
            <p className="text-xs font-bold text-slate-400 uppercase">Aguardando Aprovação</p>
            <p className="text-2xl font-black text-amber-600">{pendentesCount}</p>
          </div>
        </div>
      </div>

      {/* Search Filter */}
      <Card className="p-4">
        <Input
          placeholder="Buscar organização por nome, CNPJ ou cidade..."
          value={searchQuery}
          onChange={(e) => setSearchQuery(e.target.value)}
          leftIcon={<Search className="w-4 h-4 text-slate-400" />}
        />
      </Card>

      {/* Table */}
      {isLoading ? (
        <Card className="space-y-4 p-6">
          <Skeleton className="h-12 w-full" />
          <Skeleton className="h-14 w-full" />
          <Skeleton className="h-14 w-full" />
        </Card>
      ) : filteredEmpresas.length === 0 ? (
        <EmptyState
          icon={<Building2 className="w-7 h-7" />}
          title="Nenhuma empresa encontrada"
          description="Nenhuma organização corresponde aos filtros aplicados."
        />
      ) : (
        <Card className="p-0 overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="bg-slate-50 border-b border-slate-200/80 text-slate-500 font-bold uppercase tracking-wider">
                <tr>
                  <th className="py-3.5 px-4">Nome da Entidade</th>
                  <th className="py-3.5 px-4">Tipo</th>
                  <th className="py-3.5 px-4">Localidade</th>
                  <th className="py-3.5 px-4">Status</th>
                  <th className="py-3.5 px-4 text-right">Ações</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 font-medium text-slate-700">
                {filteredEmpresas.map((empresa) => (
                  <tr key={empresa.id} className="hover:bg-slate-50/80 transition-colors">
                    <td className="py-3.5 px-4">
                      <div>
                        <span className="font-bold text-slate-900 text-sm block">{empresa.nome}</span>
                        <span className="text-[11px] text-slate-400 font-mono">
                          CNPJ: {formatCNPJ(empresa.cnpj)} • ID #{empresa.id}
                        </span>
                      </div>
                    </td>
                    <td className="py-3.5 px-4">
                      <span className="font-semibold text-slate-700">
                        {empresa.tipo === 'PREFEITURA' ? 'Prefeitura' : 'Clínica'}
                      </span>
                    </td>
                    <td className="py-3.5 px-4">
                      <div className="flex items-center gap-1 text-slate-600">
                        <MapPin className="w-3.5 h-3.5 text-slate-400" />
                        <span>{empresa.cidade} - {empresa.estado}</span>
                      </div>
                    </td>
                    <td className="py-3.5 px-4">
                      <StatusBadge status={empresa.status} />
                    </td>
                    <td className="py-3.5 px-4 text-right">
                      <div className="flex items-center justify-end gap-1.5">
                        {empresa.status !== 'APROVADA' && empresa.status !== 'ATIVA' && (
                          <Button
                            variant="success"
                            size="sm"
                            onClick={() => setEmpresaToApprove(empresa)}
                            leftIcon={<CheckCircle2 className="w-3.5 h-3.5" />}
                          >
                            Aprovar
                          </Button>
                        )}
                        {empresa.status !== 'SUSPENSA' && (
                          <Button
                            variant="destructive"
                            size="sm"
                            onClick={() => setEmpresaToSuspend(empresa)}
                            leftIcon={<Ban className="w-3.5 h-3.5" />}
                          >
                            Suspender
                          </Button>
                        )}
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </Card>
      )}

      {/* Confirmation modal for Approve */}
      <ConfirmModal
        isOpen={!!empresaToApprove}
        onClose={() => setEmpresaToApprove(null)}
        onConfirm={handleApprove}
        title="Aprovar Empresa / Tenant"
        description={`Deseja aprovar a entrada de ${empresaToApprove?.nome} no UnityTrip?`}
        confirmText="Confirmar Aprovação"
        variant="success"
        isLoading={isActionLoading}
      />

      {/* Confirmation modal for Suspend */}
      <ConfirmModal
        isOpen={!!empresaToSuspend}
        onClose={() => setEmpresaToSuspend(null)}
        onConfirm={handleSuspend}
        title="Suspender Empresa / Tenant"
        description={`Deseja suspender temporariamente a conta de ${empresaToSuspend?.nome}? Os operadores desta empresa perderão o acesso até nova liberação.`}
        confirmText="Suspender Organização"
        variant="destructive"
        isLoading={isActionLoading}
      />
    </div>
  )
}

