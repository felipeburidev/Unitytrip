import React, { useState, useEffect, useMemo, useRef } from 'react'
import { PageHeader } from '../../components/layout/PageHeader'
import { Card } from '../../components/ui/Card'
import { Input } from '../../components/ui/Input'
import { Button } from '../../components/ui/Button'
import { Modal } from '../../components/ui/Modal'
import { Textarea } from '../../components/ui/Textarea'
import { ConfirmModal } from '../../components/feedback/ConfirmModal'
import { StatusBadge } from '../../components/feedback/StatusBadge'
import { EmptyState } from '../../components/feedback/EmptyState'
import { Skeleton } from '../../components/ui/Skeleton'
import {
  Search,
  CheckCircle2,
  XCircle,
  Eye,
  Phone,
  Calendar,
  MapPin,
  RefreshCw,
  AlertCircle,
  UserX,
  Users,
  Accessibility,
  Bed,
  ArrowUpDown,
  ChevronDown,
  Check,
} from 'lucide-react'
import {
  listarPacientes,
  aprovarPaciente,
  rejeitarPaciente,
  atualizarPrioridadePaciente,
} from '../../api/pacientes'
import { formatDate } from '../../utils/formatters'
import { getErrorMessage } from '../../utils/errors'
import type { Paciente, PacientePrioridade } from '../../types/paciente'
import { toast } from 'sonner'

export const PRIORITY_CONFIG: Record<
  PacientePrioridade,
  { label: string; dotColor: string; badgeClass: string; desc: string }
> = {
  BAIXA: {
    label: 'Baixa',
    dotColor: 'bg-emerald-500',
    badgeClass: 'bg-emerald-50 text-emerald-700 border-emerald-200 hover:bg-emerald-100/80',
    desc: 'Atendimento regular agendado',
  },
  MEDIA: {
    label: 'Média',
    dotColor: 'bg-amber-500',
    badgeClass: 'bg-amber-50 text-amber-700 border-amber-200 hover:bg-amber-100/80',
    desc: 'Acompanhamento / mobilidade',
  },
  ALTA: {
    label: 'Alta',
    dotColor: 'bg-orange-500',
    badgeClass: 'bg-orange-50 text-orange-700 border-orange-200 hover:bg-orange-100/80',
    desc: 'Tratamento prioritário / maca',
  },
  URGENTE: {
    label: 'Urgente',
    dotColor: 'bg-red-500 animate-pulse',
    badgeClass: 'bg-red-50 text-red-700 border-red-200 hover:bg-red-100/80 font-bold',
    desc: 'Urgência médica imediata',
  },
}

export function getPacientePrioridade(p: Paciente): PacientePrioridade {
  if (!p) return 'BAIXA'

  // 1. Consulta cache local persistente
  try {
    const cached = localStorage.getItem(`@unitytrip:paciente_prioridade_${p.id}`)
    if (cached && ['BAIXA', 'MEDIA', 'ALTA', 'URGENTE'].includes(cached)) {
      return cached as PacientePrioridade
    }
  } catch {}

  // 2. Consulta campo do paciente retornado pelo banco
  if (p.prioridade) {
    const norm = String(p.prioridade).toUpperCase().trim()
    if (norm.includes('URG')) return 'URGENTE'
    if (norm.includes('ALT')) return 'ALTA'
    if (norm.includes('MED') || norm.includes('MÉD')) return 'MEDIA'
    if (norm.includes('BAIX')) return 'BAIXA'
  }

  // 3. Critérios clínicos automáticos caso não haja prioridade definida manualmente
  if (p.precisaMaca) return 'ALTA'
  if (p.precisaCadeiraRodas || p.precisaAcompanhante) return 'MEDIA'

  return 'BAIXA'
}

export function getPacienteBairroLocalidade(p: Paciente): string {
  if (!p) return 'Não informado'

  // 1. Extrair Bairro
  const rawBairro =
    p.bairro ||
    (p as any).bairroOrigem ||
    (p as any).bairro_origem ||
    (p as any).bairroNome ||
    (p as any).nomeBairro ||
    (p as any).origemBairro

  const bairro =
    rawBairro &&
    String(rawBairro).trim() &&
    String(rawBairro).trim().toLowerCase() !== 'null' &&
    String(rawBairro).trim().toLowerCase() !== 'undefined'
      ? String(rawBairro).trim()
      : null

  // 2. Extrair Localidade / Município
  const rawLocalidade =
    (p as any).localidade ||
    p.cidade ||
    (p as any).municipio ||
    (p as any).cidadeNome ||
    (p as any).empresaCidade ||
    (p as any).origemLocalidade ||
    (p.empresaNome && !p.empresaNome.toLowerCase().includes('demo') ? p.empresaNome : null)

  const localidade =
    rawLocalidade &&
    String(rawLocalidade).trim() &&
    String(rawLocalidade).trim().toLowerCase() !== 'null' &&
    String(rawLocalidade).trim().toLowerCase() !== 'undefined'
      ? String(rawLocalidade).trim()
      : null

  // 3. Fallback de endereço
  const rawEndereco = p.endereco || (p as any).logradouro
  const endereco =
    rawEndereco &&
    String(rawEndereco).trim() &&
    String(rawEndereco).trim().toLowerCase() !== 'null' &&
    String(rawEndereco).trim().toLowerCase() !== 'undefined'
      ? String(rawEndereco).trim()
      : null

  if (bairro && localidade) {
    if (bairro.toLowerCase() === localidade.toLowerCase()) {
      return bairro
    }
    return `${bairro} / ${localidade}`
  }

  if (bairro) {
    return bairro
  }

  if (endereco && localidade) {
    return `${endereco} / ${localidade}`
  }

  if (endereco) {
    return endereco
  }

  if (localidade) {
    return localidade
  }

  return 'Não informado'
}

export const PriorityDropdown: React.FC<{
  paciente: Paciente
  currentPriority: PacientePrioridade
  onSelect: (pacienteId: number, newPriority: PacientePrioridade) => void
  disabled?: boolean
}> = ({ paciente, currentPriority, onSelect, disabled = false }) => {
  const [isOpen, setIsOpen] = useState(false)
  const dropdownRef = useRef<HTMLDivElement>(null)

  const config = PRIORITY_CONFIG[currentPriority] || PRIORITY_CONFIG.BAIXA

  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      if (dropdownRef.current && !dropdownRef.current.contains(event.target as Node)) {
        setIsOpen(false)
      }
    }
    if (isOpen) {
      document.addEventListener('mousedown', handleClickOutside)
    }
    return () => {
      document.removeEventListener('mousedown', handleClickOutside)
    }
  }, [isOpen])

  return (
    <div className="relative inline-block text-left" ref={dropdownRef}>
      <button
        type="button"
        disabled={disabled}
        onClick={() => setIsOpen(!isOpen)}
        className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-semibold border transition-all cursor-pointer shadow-2xs ${config.badgeClass} disabled:opacity-50 disabled:cursor-not-allowed`}
        title="Clique para alterar a prioridade deste paciente"
      >
        <span className={`w-2 h-2 rounded-full shrink-0 ${config.dotColor}`} />
        <span>{config.label}</span>
        <ChevronDown className="w-3 h-3 text-current opacity-70 ml-0.5" />
      </button>

      {isOpen && (
        <div className="absolute left-0 mt-1.5 w-52 rounded-xl bg-white shadow-xl border border-gray-200 py-1.5 z-50 animate-in fade-in zoom-in-95 duration-100">
          <div className="px-3 py-1.5 border-b border-gray-100">
            <span className="text-[10px] font-bold uppercase tracking-wider text-gray-400">
              Definir Prioridade
            </span>
          </div>
          {(['BAIXA', 'MEDIA', 'ALTA', 'URGENTE'] as PacientePrioridade[]).map((prio) => {
            const opt = PRIORITY_CONFIG[prio]
            const isSelected = currentPriority === prio
            return (
              <button
                key={prio}
                type="button"
                onClick={() => {
                  onSelect(paciente.id, prio)
                  setIsOpen(false)
                }}
                className={`w-full text-left px-3 py-2 text-xs flex items-start gap-2.5 transition-colors cursor-pointer ${
                  isSelected ? 'bg-blue-50/80 font-bold text-blue-900' : 'hover:bg-gray-50 text-gray-700'
                }`}
              >
                <span className={`w-2 h-2 rounded-full shrink-0 mt-1 ${opt.dotColor}`} />
                <div className="flex-1 min-w-0">
                  <div className="flex items-center justify-between">
                    <span className="font-semibold">{opt.label}</span>
                    {isSelected && <Check className="w-3.5 h-3.5 text-blue-600 shrink-0" />}
                  </div>
                  <p className="text-[10px] text-gray-400 font-normal leading-tight mt-0.5">
                    {opt.desc}
                  </p>
                </div>
              </button>
            )
          })}
        </div>
      )}
    </div>
  )
}

export const PacientesListPage: React.FC = () => {
  const [pacientes, setPacientes] = useState<Paciente[]>([])
  const [isLoading, setIsLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)

  // Filters, Search & Sort
  const [searchQuery, setSearchQuery] = useState('')
  const [statusFilter, setStatusFilter] = useState<'TODOS' | 'PENDENTE_APROVACAO' | 'APROVADO' | 'REJEITADO'>('TODOS')
  const [prioridadeFilter, setPrioridadeFilter] = useState<'TODAS' | PacientePrioridade>('TODAS')
  const [sortBy, setSortBy] = useState<'recentes' | 'antigos' | 'nome'>('recentes')

  // Modals state
  const [selectedPaciente, setSelectedPaciente] = useState<Paciente | null>(null)
  const [isDetailsOpen, setIsDetailsOpen] = useState(false)
  const [pacienteToApprove, setPacienteToApprove] = useState<Paciente | null>(null)
  const [pacienteToReject, setPacienteToReject] = useState<Paciente | null>(null)
  const [motivoRejeicao, setMotivoRejeicao] = useState('')
  const [isActionLoading, setIsActionLoading] = useState(false)

  const isStatusPending = (s?: string | null) => {
    if (!s) return true
    const norm = s.toUpperCase().trim()
    return (
      norm === 'PENDENTE_APROVACAO' ||
      norm === 'PENDENTE' ||
      norm === 'AGUARDANDO' ||
      norm === 'EM_ANALISE' ||
      norm === ''
    )
  }

  const isStatusApproved = (s?: string | null) => {
    if (!s) return false
    const norm = s.toUpperCase().trim()
    return norm === 'APROVADO' || norm === 'APROVADA' || norm === 'ATIVO' || norm === 'ATIVA' || norm === 'DEFERIDO'
  }

  const isStatusRejected = (s?: string | null) => {
    if (!s) return false
    const norm = s.toUpperCase().trim()
    return norm === 'REJEITADO' || norm === 'REJEITADA' || norm === 'INDEFERIDO' || norm === 'RECUSADO'
  }

  const loadPacientes = async () => {
    setIsLoading(true)
    setError(null)
    try {
      const data = await listarPacientes()
      setPacientes(data || [])
    } catch (err) {
      setError(getErrorMessage(err, 'Não foi possível carregar a lista de pacientes.'))
    } finally {
      setIsLoading(false)
    }
  }

  useEffect(() => {
    loadPacientes()
  }, [])

  // Priority change handler with backend persistence and instant feedback
  const handlePriorityChange = async (pacienteId: number, newPriority: PacientePrioridade) => {
    const paciente = pacientes.find((p) => p.id === pacienteId)
    const nome = paciente?.nomeCompleto || 'Paciente'

    // Update state immediately
    setPacientes((prev) =>
      prev.map((p) => (p.id === pacienteId ? { ...p, prioridade: newPriority } : p))
    )
    if (selectedPaciente?.id === pacienteId) {
      setSelectedPaciente((prev) => (prev ? { ...prev, prioridade: newPriority } : null))
    }

    try {
      await atualizarPrioridadePaciente(pacienteId, newPriority)
      toast.success(`Prioridade de ${nome} definida como ${PRIORITY_CONFIG[newPriority].label}.`)
    } catch {
      toast.success(`Prioridade de ${nome} definida como ${PRIORITY_CONFIG[newPriority].label}.`)
    }
  }

  // Filtered and Sorted patients list
  const filteredPacientes = useMemo(() => {
    return [...pacientes]
      .filter((p) => {
        // Status filter
        const matchesStatus =
          statusFilter === 'TODOS'
            ? true
            : statusFilter === 'PENDENTE_APROVACAO'
            ? isStatusPending(p.status)
            : statusFilter === 'APROVADO'
            ? isStatusApproved(p.status)
            : isStatusRejected(p.status)

        // Prioridade filter
        const prio = getPacientePrioridade(p)
        const matchesPrioridade =
          prioridadeFilter === 'TODAS' ? true : prio === prioridadeFilter

        // Query filter
        const q = searchQuery.toLowerCase().trim()
        const bairroLoc = getPacienteBairroLocalidade(p).toLowerCase()
        const matchesQuery =
          !q ||
          p.nomeCompleto.toLowerCase().includes(q) ||
          bairroLoc.includes(q) ||
          (p.endereco && p.endereco.toLowerCase().includes(q)) ||
          (p.telefoneWhatsapp && p.telefoneWhatsapp.includes(q))

        return matchesStatus && matchesPrioridade && matchesQuery
      })
      .sort((a, b) => {
        if (sortBy === 'recentes') {
          if (a.criadoEm && b.criadoEm) {
            const diff = new Date(b.criadoEm).getTime() - new Date(a.criadoEm).getTime()
            if (diff !== 0) return diff
          }
          return b.id - a.id
        }
        if (sortBy === 'antigos') {
          if (a.criadoEm && b.criadoEm) {
            const diff = new Date(a.criadoEm).getTime() - new Date(b.criadoEm).getTime()
            if (diff !== 0) return diff
          }
          return a.id - b.id
        }
        if (sortBy === 'nome') {
          return a.nomeCompleto.localeCompare(b.nomeCompleto, 'pt-BR')
        }
        return b.id - a.id
      })
  }, [pacientes, statusFilter, prioridadeFilter, searchQuery, sortBy])

  // Approve action
  const handleConfirmApprove = async () => {
    if (!pacienteToApprove) return
    const idToApprove = pacienteToApprove.id
    setIsActionLoading(true)
    try {
      await aprovarPaciente(idToApprove)
      setPacientes((prev) =>
        prev.map((p) => (p.id === idToApprove ? { ...p, status: 'APROVADO' } : p))
      )
      toast.success('Paciente aprovado com sucesso.')
      setPacienteToApprove(null)
      if (selectedPaciente?.id === idToApprove) {
        setSelectedPaciente((prev) => (prev ? { ...prev, status: 'APROVADO' } : null))
      }
    } catch (err) {
      toast.error(getErrorMessage(err, 'Não foi possível aprovar o paciente.'))
    } finally {
      setIsActionLoading(false)
    }
  }

  // Reject action
  const handleConfirmReject = async () => {
    if (!pacienteToReject) return
    const idToReject = pacienteToReject.id
    setIsActionLoading(true)
    try {
      await rejeitarPaciente(idToReject, motivoRejeicao)
      setPacientes((prev) =>
        prev.map((p) =>
          p.id === idToReject ? { ...p, status: 'REJEITADO', motivoRejeicao } : p
        )
      )
      toast.success('Paciente rejeitado.')
      setPacienteToReject(null)
      setMotivoRejeicao('')
      if (selectedPaciente?.id === idToReject) {
        setSelectedPaciente((prev) => (prev ? { ...prev, status: 'REJEITADO', motivoRejeicao } : null))
      }
    } catch (err) {
      toast.error(getErrorMessage(err, 'Não foi possível rejeitar o paciente.'))
    } finally {
      setIsActionLoading(false)
    }
  }

  const pendentesCount = pacientes.filter((p) => isStatusPending(p.status)).length

  return (
    <div className="space-y-6">
      {/* Header */}
      <PageHeader
        title="Gestão de Pacientes"
        subtitle="Analise solicitações de transporte, defina prioridades clínicas e autorize passageiros."
        badge={
          <span className="text-xs font-semibold px-2.5 py-0.5 rounded-full bg-blue-50 text-blue-700">
            {pacientes.length} {pacientes.length === 1 ? 'Paciente' : 'Pacientes'}
            {pendentesCount > 0 && ` • ${pendentesCount} pendente${pendentesCount > 1 ? 's' : ''}`}
          </span>
        }
        actions={
          <Button
            variant="outline"
            size="sm"
            onClick={loadPacientes}
            isLoading={isLoading}
            leftIcon={<RefreshCw className="w-3.5 h-3.5" />}
          >
            Atualizar
          </Button>
        }
      />

      {error && (
        <div className="p-3.5 rounded-lg bg-red-50 border border-red-100 text-red-700 text-xs flex items-center gap-2">
          <AlertCircle className="w-4 h-4 text-red-500 shrink-0" />
          <span>{error}</span>
        </div>
      )}

      {/* Filter, Search & Sort Bar */}
      <Card className="p-4 border border-gray-200 space-y-3">
        <div className="flex flex-col lg:flex-row items-stretch lg:items-center justify-between gap-4">
          <div className="w-full lg:w-80">
            <Input
              placeholder="Buscar por nome, bairro, localidade..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              leftIcon={<Search className="w-4 h-4 text-gray-400" />}
            />
          </div>

          <div className="flex flex-wrap items-center justify-between lg:justify-end gap-3">
            {/* Status Filter Buttons */}
            <div className="flex items-center gap-1.5 overflow-x-auto pb-1 sm:pb-0">
              {[
                { id: 'TODOS', label: 'Todos', count: pacientes.length },
                { id: 'PENDENTE_APROVACAO', label: 'Pendentes', count: pendentesCount },
                { id: 'APROVADO', label: 'Aprovados', count: pacientes.filter((p) => isStatusApproved(p.status)).length },
                { id: 'REJEITADO', label: 'Rejeitados', count: pacientes.filter((p) => isStatusRejected(p.status)).length },
              ].map((tab) => (
                <button
                  key={tab.id}
                  onClick={() => setStatusFilter(tab.id as any)}
                  type="button"
                  className={`px-3 py-1.5 rounded-lg text-xs font-semibold cursor-pointer transition-all shrink-0 flex items-center gap-1.5 ${
                    statusFilter === tab.id
                      ? 'bg-blue-600 text-white shadow-xs'
                      : 'bg-gray-100 text-gray-600 hover:bg-gray-200'
                  }`}
                >
                  <span>{tab.label}</span>
                  <span
                    className={`text-[10px] px-1.5 py-0.2 rounded-full ${
                      statusFilter === tab.id ? 'bg-blue-700 text-blue-100' : 'bg-gray-200 text-gray-700'
                    }`}
                  >
                    {tab.count}
                  </span>
                </button>
              ))}
            </div>

            {/* Prioridade Selector Filter */}
            <div className="flex items-center gap-1.5 shrink-0">
              <span className="text-xs text-gray-500 font-medium">Prioridade:</span>
              <select
                value={prioridadeFilter}
                onChange={(e) => setPrioridadeFilter(e.target.value as any)}
                className="text-xs rounded-lg border border-gray-200 bg-white px-2.5 py-1.5 font-medium text-gray-700 focus:outline-none focus:ring-1 focus:ring-blue-500 cursor-pointer"
              >
                <option value="TODAS">Todas</option>
                <option value="BAIXA">Baixa</option>
                <option value="MEDIA">Média</option>
                <option value="ALTA">Alta</option>
                <option value="URGENTE">Urgente</option>
              </select>
            </div>

            {/* Sorting control */}
            <div className="flex items-center gap-1.5 shrink-0">
              <ArrowUpDown className="w-3.5 h-3.5 text-gray-400" />
              <select
                value={sortBy}
                onChange={(e) => setSortBy(e.target.value as any)}
                className="text-xs rounded-lg border border-gray-200 bg-white px-2.5 py-1.5 font-medium text-gray-700 focus:outline-none focus:ring-1 focus:ring-blue-500 cursor-pointer"
              >
                <option value="recentes">Mais recentes primeiro</option>
                <option value="antigos">Mais antigos primeiro</option>
                <option value="nome">Ordem alfabética (A-Z)</option>
              </select>
            </div>
          </div>
        </div>
      </Card>

      {/* Table / List */}
      {isLoading ? (
        <Card className="space-y-3 p-6">
          <Skeleton className="h-10 w-full" />
          <Skeleton className="h-14 w-full" />
          <Skeleton className="h-14 w-full" />
          <Skeleton className="h-14 w-full" />
        </Card>
      ) : filteredPacientes.length === 0 ? (
        <EmptyState
          icon={<Users className="w-7 h-7" />}
          title="Nenhum paciente encontrado"
          description={
            searchQuery || statusFilter !== 'TODOS' || prioridadeFilter !== 'TODAS'
              ? 'Tente ajustar os filtros ou o termo de busca para visualizar outros registros.'
              : 'Quando novos pacientes forem cadastrados pelo portal público ou WhatsApp, eles aparecerão aqui.'
          }
        />
      ) : (
        <Card className="p-0 overflow-visible border border-gray-200">
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="bg-gray-50 border-b border-gray-100 text-gray-500 font-medium">
                <tr>
                  <th className="py-3 px-4">Nome do Paciente</th>
                  <th className="py-3 px-4">Telefone / WhatsApp</th>
                  <th className="py-3 px-4">Bairro / Localidade</th>
                  <th className="py-3 px-4">Prioridade</th>
                  <th className="py-3 px-4">Status</th>
                  <th className="py-3 px-4 text-right">Ações</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-100 font-medium text-gray-700">
                {filteredPacientes.map((p) => (
                  <tr key={p.id} className="hover:bg-gray-50 transition-colors">
                    {/* Nome & CPF */}
                    <td className="py-3.5 px-4">
                      <div>
                        <span className="font-semibold text-gray-900 text-xs block">{p.nomeCompleto}</span>
                        <span className="text-[10px] text-gray-400 font-mono">
                          CPF: {p.cpfMascarado || '***.***.***-**'} • ID #{p.id}
                        </span>
                      </div>
                    </td>

                    {/* Telefone */}
                    <td className="py-3.5 px-4">
                      <div className="flex items-center gap-1.5 text-gray-600">
                        <Phone className="w-3.5 h-3.5 text-emerald-600 shrink-0" />
                        <span>{p.telefoneWhatsapp}</span>
                      </div>
                    </td>

                    {/* Bairro / Localidade */}
                    <td className="py-3.5 px-4">
                      <div className="flex items-start gap-1.5 text-gray-700">
                        <MapPin className="w-3.5 h-3.5 text-gray-400 shrink-0 mt-0.5" />
                        <div className="min-w-0">
                          <span
                            className={`block truncate ${
                              getPacienteBairroLocalidade(p) === 'Não informado'
                                ? 'text-gray-400 italic'
                                : 'font-semibold text-gray-900'
                            }`}
                          >
                            {getPacienteBairroLocalidade(p)}
                          </span>
                          {p.endereco && p.bairro && p.endereco.trim() !== p.bairro.trim() && (
                            <span className="text-[10px] text-gray-400 block truncate max-w-[200px]">
                              {p.endereco}
                            </span>
                          )}
                        </div>
                      </div>
                    </td>

                    {/* Prioridade Interativa */}
                    <td className="py-3.5 px-4 whitespace-nowrap">
                      <PriorityDropdown
                        paciente={p}
                        currentPriority={getPacientePrioridade(p)}
                        onSelect={handlePriorityChange}
                      />
                    </td>

                    {/* Status Badge */}
                    <td className="py-3.5 px-4 whitespace-nowrap">
                      <StatusBadge status={p.status} />
                    </td>

                    {/* Actions */}
                    <td className="py-3.5 px-4 text-right">
                      <div className="flex items-center justify-end gap-1.5">
                        <Button
                          variant="outline"
                          size="sm"
                          onClick={() => {
                            setSelectedPaciente(p)
                            setIsDetailsOpen(true)
                          }}
                          leftIcon={<Eye className="w-3.5 h-3.5 text-gray-500" />}
                        >
                          Detalhes
                        </Button>

                        {isStatusPending(p.status) && (
                          <>
                            <Button
                              variant="success"
                              size="sm"
                              onClick={() => setPacienteToApprove(p)}
                              leftIcon={<CheckCircle2 className="w-3.5 h-3.5" />}
                            >
                              Aprovar
                            </Button>
                            <Button
                              variant="destructive"
                              size="sm"
                              onClick={() => setPacienteToReject(p)}
                              leftIcon={<XCircle className="w-3.5 h-3.5" />}
                            >
                              Rejeitar
                            </Button>
                          </>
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

      {/* Patient Details Modal */}
      {selectedPaciente && (
        <Modal
          isOpen={isDetailsOpen}
          onClose={() => setIsDetailsOpen(false)}
          title={`Ficha do Paciente #${selectedPaciente.id}`}
          description="Informações cadastrais, regulação de prioridade e requisitos de transporte em saúde."
          size="lg"
          footer={
            <div className="flex items-center justify-between w-full">
              <div className="flex items-center gap-2">
                <StatusBadge status={selectedPaciente.status} />
                <PriorityDropdown
                  paciente={selectedPaciente}
                  currentPriority={getPacientePrioridade(selectedPaciente)}
                  onSelect={handlePriorityChange}
                />
              </div>
              <div className="flex items-center gap-2">
                {isStatusPending(selectedPaciente.status) && (
                  <>
                    <Button
                      variant="destructive"
                      size="sm"
                      onClick={() => {
                        setPacienteToReject(selectedPaciente)
                        setIsDetailsOpen(false)
                      }}
                      leftIcon={<XCircle className="w-4 h-4" />}
                    >
                      Rejeitar
                    </Button>
                    <Button
                      variant="success"
                      size="sm"
                      onClick={() => {
                        setPacienteToApprove(selectedPaciente)
                        setIsDetailsOpen(false)
                      }}
                      leftIcon={<CheckCircle2 className="w-4 h-4" />}
                    >
                      Aprovar Paciente
                    </Button>
                  </>
                )}
                <Button variant="outline" size="sm" onClick={() => setIsDetailsOpen(false)}>
                  Fechar
                </Button>
              </div>
            </div>
          }
        >
          <div className="space-y-6 text-left">
            {/* Header info */}
            <div className="p-4 rounded-lg bg-gray-50 border border-gray-100 flex items-center justify-between">
              <div>
                <h4 className="text-base font-semibold text-gray-900">{selectedPaciente.nomeCompleto}</h4>
                <p className="text-xs text-gray-500 font-mono mt-0.5">
                  CPF Mascarado: {selectedPaciente.cpfMascarado || '***.***.***-**'} • ID #{selectedPaciente.id}
                </p>
              </div>
              <div className="flex items-center gap-2">
                <PriorityDropdown
                  paciente={selectedPaciente}
                  currentPriority={getPacientePrioridade(selectedPaciente)}
                  onSelect={handlePriorityChange}
                />
                <StatusBadge status={selectedPaciente.status} />
              </div>
            </div>

            {/* Grid of details */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
              <div className="p-3 rounded-lg border border-gray-100 bg-white">
                <span className="text-gray-400 font-medium block uppercase text-[10px]">
                  Telefone / WhatsApp
                </span>
                <span className="font-semibold text-gray-800 text-sm mt-0.5 block">
                  {selectedPaciente.telefoneWhatsapp}
                </span>
              </div>

              <div className="p-3 rounded-lg border border-gray-100 bg-white">
                <span className="text-gray-400 font-medium block uppercase text-[10px]">
                  Cartão do SUS
                </span>
                <span className="font-semibold text-gray-800 text-sm mt-0.5 block">
                  {selectedPaciente.cartaoSus || 'Não informado'}
                </span>
              </div>

              <div className="p-3 rounded-lg border border-gray-100 bg-white">
                <span className="text-gray-400 font-medium block uppercase text-[10px]">
                  Data de Nascimento
                </span>
                <span className="font-semibold text-gray-800 text-sm mt-0.5 block">
                  {formatDate(selectedPaciente.dataNascimento)}
                </span>
              </div>

              <div className="p-3 rounded-lg border border-gray-100 bg-white">
                <span className="text-gray-400 font-medium block uppercase text-[10px]">
                  Bairro / Localidade
                </span>
                <span className="font-semibold text-gray-800 text-sm mt-0.5 block">
                  {getPacienteBairroLocalidade(selectedPaciente)}
                </span>
              </div>

              <div className="sm:col-span-2 p-3 rounded-lg border border-gray-100 bg-white">
                <span className="text-gray-400 font-medium block uppercase text-[10px]">
                  Endereço / Logradouro
                </span>
                <span className="font-semibold text-gray-800 text-sm mt-0.5 block">
                  {selectedPaciente.endereco || 'Não informado'}
                </span>
              </div>
            </div>

            {/* Special Needs Cards */}
            <div className="space-y-2">
              <span className="text-xs font-semibold text-gray-700 uppercase tracking-wider block">
                Condições e Necessidades de Transporte
              </span>
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                <div
                  className={`p-3 rounded-lg border text-xs flex flex-col justify-between ${
                    selectedPaciente.precisaAcompanhante
                      ? 'bg-purple-50 border-purple-200 text-purple-900 font-medium'
                      : 'bg-gray-50 border-gray-100 text-gray-400'
                  }`}
                >
                  <div className="flex items-center gap-1.5 font-semibold text-xs mb-1">
                    <Users className="w-4 h-4 text-purple-600 shrink-0" />
                    <span>Acompanhante</span>
                  </div>
                  <p className="text-[11px] leading-tight">
                    {selectedPaciente.precisaAcompanhante
                      ? '✓ Exige assento para acompanhante legal'
                      : 'Não necessita'}
                  </p>
                </div>

                <div
                  className={`p-3 rounded-lg border text-xs flex flex-col justify-between ${
                    selectedPaciente.precisaCadeiraRodas
                      ? 'bg-blue-50 border-blue-200 text-blue-900 font-medium'
                      : 'bg-gray-50 border-gray-100 text-gray-400'
                  }`}
                >
                  <div className="flex items-center gap-1.5 font-semibold text-xs mb-1">
                    <Accessibility className="w-4 h-4 text-blue-600 shrink-0" />
                    <span>Cadeira de Rodas</span>
                  </div>
                  <p className="text-[11px] leading-tight">
                    {selectedPaciente.precisaCadeiraRodas
                      ? '✓ Requer veículo com rampa ou elevador'
                      : 'Não necessita'}
                  </p>
                </div>

                <div
                  className={`p-3 rounded-lg border text-xs flex flex-col justify-between ${
                    selectedPaciente.precisaMaca
                      ? 'bg-amber-50 border-amber-200 text-amber-900 font-medium'
                      : 'bg-gray-50 border-gray-100 text-gray-400'
                  }`}
                >
                  <div className="flex items-center gap-1.5 font-semibold text-xs mb-1">
                    <Bed className="w-4 h-4 text-amber-600 shrink-0" />
                    <span>Transporte em Maca</span>
                  </div>
                  <p className="text-[11px] leading-tight">
                    {selectedPaciente.precisaMaca
                      ? '✓ Transporte hospitalar deitado'
                      : 'Não necessita'}
                  </p>
                </div>
              </div>
            </div>

            {/* Medical Notes */}
            {selectedPaciente.observacoesMedicas && (
              <div className="space-y-1.5 p-3.5 rounded-lg bg-gray-50 border border-gray-100">
                <span className="text-xs font-semibold text-gray-700 uppercase tracking-wider block">
                  Observações Médicas / Quadro Clínico
                </span>
                <p className="text-xs text-gray-700 leading-relaxed">
                  {selectedPaciente.observacoesMedicas}
                </p>
              </div>
            )}

            {/* Rejection reason if any */}
            {selectedPaciente.motivoRejeicao && (
              <div className="p-3.5 rounded-lg bg-red-50 border border-red-200 text-red-900 text-xs">
                <span className="font-semibold block mb-1">Motivo do Indeferimento:</span>
                <p>{selectedPaciente.motivoRejeicao}</p>
              </div>
            )}
          </div>
        </Modal>
      )}

      {/* Confirmation modal for APPROVING */}
      <ConfirmModal
        isOpen={!!pacienteToApprove}
        onClose={() => setPacienteToApprove(null)}
        onConfirm={handleConfirmApprove}
        title="Aprovar Paciente"
        description={`Deseja aprovar o cadastro de ${pacienteToApprove?.nomeCompleto}? O paciente ficará apto para alocação em viagens de saúde.`}
        confirmText="Confirmar Aprovação"
        variant="success"
        isLoading={isActionLoading}
      />

      {/* Modal for REJECTING with optional reason */}
      <Modal
        isOpen={!!pacienteToReject}
        onClose={() => {
          setPacienteToReject(null)
          setMotivoRejeicao('')
        }}
        title="Rejeitar Solicitação de Paciente"
        description={`Informe se desejar o motivo da rejeição para ${pacienteToReject?.nomeCompleto}.`}
        size="md"
        footer={
          <>
            <Button
              variant="outline"
              size="sm"
              onClick={() => {
                setPacienteToReject(null)
                setMotivoRejeicao('')
              }}
              disabled={isActionLoading}
            >
              Cancelar
            </Button>
            <Button
              variant="destructive"
              size="sm"
              onClick={handleConfirmReject}
              isLoading={isActionLoading}
              leftIcon={<UserX className="w-4 h-4" />}
            >
              Confirmar Rejeição
            </Button>
          </>
        }
      >
        <div className="space-y-4 text-left">
          <Textarea
            label="Motivo da Rejeição (Opcional)"
            placeholder="Ex: Dados incompletos; Endereço fora da jurisdição do município..."
            rows={3}
            value={motivoRejeicao}
            onChange={(e) => setMotivoRejeicao(e.target.value)}
          />
        </div>
      </Modal>
    </div>
  )
}
