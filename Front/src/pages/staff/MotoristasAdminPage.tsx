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
  Car,
  Search,
  CheckCircle2,
  XCircle,
  RefreshCw,
  AlertCircle,
  Phone,
  Mail,
  CreditCard,
  Calendar,
} from 'lucide-react'
import { listarMotoristas, aprovarMotorista, rejeitarMotorista } from '../../api/motoristas'
import { formatDate, formatPhone } from '../../utils/formatters'
import { getErrorMessage } from '../../utils/errors'
import type { Motorista } from '../../types/motorista'
import { toast } from 'sonner'

export const MotoristasAdminPage: React.FC = () => {
  const [motoristas, setMotoristas] = useState<Motorista[]>([])
  const [isLoading, setIsLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [searchQuery, setSearchQuery] = useState('')

  const [motoristaToApprove, setMotoristaToApprove] = useState<Motorista | null>(null)
  const [motoristaToReject, setMotoristaToReject] = useState<Motorista | null>(null)
  const [isActionLoading, setIsActionLoading] = useState(false)

  const loadMotoristas = async () => {
    setIsLoading(true)
    setError(null)
    try {
      const data = await listarMotoristas()
      setMotoristas(data || [])
    } catch (err) {
      setError(getErrorMessage(err, 'Não foi possível carregar a lista de motoristas.'))
    } finally {
      setIsLoading(false)
    }
  }

  useEffect(() => {
    loadMotoristas()
  }, [])

  const filteredMotoristas = useMemo(() => {
    const q = searchQuery.toLowerCase().trim()
    if (!q) return motoristas
    return motoristas.filter(
      (m) =>
        m.nome.toLowerCase().includes(q) ||
        m.email.toLowerCase().includes(q) ||
        m.cnh.includes(q) ||
        (m.telefone && m.telefone.includes(q))
    )
  }, [motoristas, searchQuery])

  const handleApprove = async () => {
    if (!motoristaToApprove) return
    setIsActionLoading(true)
    try {
      const updated = await aprovarMotorista(motoristaToApprove.id)
      setMotoristas((prev) =>
        prev.map((m) => (m.id === updated.id ? { ...m, status: 'APROVADO' } : m))
      )
      toast.success('Motorista parceiro aprovado com sucesso.')
      setMotoristaToApprove(null)
    } catch (err) {
      toast.error(getErrorMessage(err, 'Erro ao aprovar motorista.'))
    } finally {
      setIsActionLoading(false)
    }
  }

  const handleReject = async () => {
    if (!motoristaToReject) return
    setIsActionLoading(true)
    try {
      const updated = await rejeitarMotorista(motoristaToReject.id)
      setMotoristas((prev) =>
        prev.map((m) => (m.id === updated.id ? { ...m, status: 'REJEITADO' } : m))
      )
      toast.success('Cadastro do motorista rejeitado.')
      setMotoristaToReject(null)
    } catch (err) {
      toast.error(getErrorMessage(err, 'Erro ao rejeitar motorista.'))
    } finally {
      setIsActionLoading(false)
    }
  }

  return (
    <div className="space-y-6">
      <PageHeader
        title="Gestão de Motoristas Parceiros"
        subtitle="Validação e autorização de condutores no marketplace universal do UnityTrip."
        badge={
          <span className="text-xs font-bold px-2.5 py-0.5 rounded-full bg-emerald-100 text-emerald-800">
            {motoristas.length} Motoristas
          </span>
        }
        actions={
          <Button
            variant="outline"
            size="sm"
            onClick={loadMotoristas}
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

      {/* Search Bar */}
      <Card className="p-4">
        <Input
          placeholder="Buscar por nome, e-mail, CNH ou telefone..."
          value={searchQuery}
          onChange={(e) => setSearchQuery(e.target.value)}
          leftIcon={<Search className="w-4 h-4 text-slate-400" />}
        />
      </Card>

      {/* Motoristas Table */}
      {isLoading ? (
        <Card className="space-y-4 p-6">
          <Skeleton className="h-12 w-full" />
          <Skeleton className="h-14 w-full" />
          <Skeleton className="h-14 w-full" />
        </Card>
      ) : filteredMotoristas.length === 0 ? (
        <EmptyState
          icon={<Car className="w-7 h-7" />}
          title="Nenhum motorista encontrado"
          description="Quando motoristas realizarem o cadastro público, eles aparecerão aqui para validação de CNH e aprovação."
        />
      ) : (
        <Card className="p-0 overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="bg-slate-50 border-b border-slate-200/80 text-slate-500 font-bold uppercase tracking-wider">
                <tr>
                  <th className="py-3.5 px-4">Nome do Motorista</th>
                  <th className="py-3.5 px-4">Contato</th>
                  <th className="py-3.5 px-4">CNH / Categoria</th>
                  <th className="py-3.5 px-4">Validade CNH</th>
                  <th className="py-3.5 px-4">Chave PIX</th>
                  <th className="py-3.5 px-4">Status</th>
                  <th className="py-3.5 px-4 text-right">Ações</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 font-medium text-slate-700">
                {filteredMotoristas.map((m) => (
                  <tr key={m.id} className="hover:bg-slate-50/80 transition-colors">
                    <td className="py-3.5 px-4">
                      <div>
                        <span className="font-bold text-slate-900 text-sm block">{m.nome}</span>
                        <span className="text-[11px] text-slate-400 font-mono">
                          CPF: {m.cpfMascarado || '***.***.***-**'} • ID #{m.id}
                        </span>
                      </div>
                    </td>
                    <td className="py-3.5 px-4">
                      <div className="space-y-0.5">
                        <div className="flex items-center gap-1.5 text-slate-700">
                          <Phone className="w-3.5 h-3.5 text-emerald-600 shrink-0" />
                          <span>{formatPhone(m.telefone)}</span>
                        </div>
                        <div className="flex items-center gap-1.5 text-slate-400 text-[11px]">
                          <Mail className="w-3 h-3 shrink-0" />
                          <span>{m.email}</span>
                        </div>
                      </div>
                    </td>
                    <td className="py-3.5 px-4">
                      <div className="flex items-center gap-1.5">
                        <span className="px-2 py-0.5 rounded-md font-bold bg-slate-100 text-slate-800 border border-slate-200">
                          Cat. {m.cnhCategoria}
                        </span>
                        <span className="font-mono text-slate-600 text-[11px]">{m.cnh}</span>
                      </div>
                    </td>
                    <td className="py-3.5 px-4">
                      <div className="flex items-center gap-1 text-slate-700">
                        <Calendar className="w-3.5 h-3.5 text-slate-400" />
                        <span>{formatDate(m.cnhValidade)}</span>
                      </div>
                    </td>
                    <td className="py-3.5 px-4">
                      <span className="text-slate-600 font-mono text-[11px]">
                        {m.chavePix || 'Não informada'}
                      </span>
                    </td>
                    <td className="py-3.5 px-4">
                      <StatusBadge status={m.status} />
                    </td>
                    <td className="py-3.5 px-4 text-right">
                      <div className="flex items-center justify-end gap-1.5">
                        {(m.status === 'PENDENTE_APROVACAO' || m.status === 'PENDENTE') && (
                          <>
                            <Button
                              variant="success"
                              size="sm"
                              onClick={() => setMotoristaToApprove(m)}
                              leftIcon={<CheckCircle2 className="w-3.5 h-3.5" />}
                            >
                              Aprovar
                            </Button>
                            <Button
                              variant="destructive"
                              size="sm"
                              onClick={() => setMotoristaToReject(m)}
                              leftIcon={<XCircle className="w-3.5 h-3.5" />}
                            >
                              Rejeitar
                            </Button>
                          </>
                        )}
                        {m.status === 'APROVADO' && (
                          <span className="text-[11px] font-bold text-emerald-600">Aprovado</span>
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
        isOpen={!!motoristaToApprove}
        onClose={() => setMotoristaToApprove(null)}
        onConfirm={handleApprove}
        title="Aprovar Motorista"
        description={`Deseja aprovar o cadastro profissional de ${motoristaToApprove?.nome}? Ele poderá fazer login e operar viagens da plataforma.`}
        confirmText="Confirmar Aprovação"
        variant="success"
        isLoading={isActionLoading}
      />

      {/* Confirmation modal for Reject */}
      <ConfirmModal
        isOpen={!!motoristaToReject}
        onClose={() => setMotoristaToReject(null)}
        onConfirm={handleReject}
        title="Rejeitar Motorista"
        description={`Deseja recusar o cadastro de ${motoristaToReject?.nome}?`}
        confirmText="Rejeitar Cadastro"
        variant="destructive"
        isLoading={isActionLoading}
      />
    </div>
  )
}

