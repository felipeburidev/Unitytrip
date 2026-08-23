import React, { useState, useEffect, useMemo } from 'react'
import { PageHeader } from '../../components/layout/PageHeader'
import { Card } from '../../components/ui/Card'
import { Input } from '../../components/ui/Input'
import { Select } from '../../components/ui/Select'
import { Button } from '../../components/ui/Button'
import { Modal } from '../../components/ui/Modal'
import { StatusBadge } from '../../components/feedback/StatusBadge'
import { EmptyState } from '../../components/feedback/EmptyState'
import { Skeleton } from '../../components/ui/Skeleton'
import {
  Route,
  Calendar,
  Clock,
  Car,
  UserCheck,
  UserPlus,
  RefreshCw,
  AlertCircle,
  KeyRound,
  MapPin,
  Hospital,
  Plus,
  Users,
  Search,
  ArrowUpDown,
  CheckCircle2,
} from 'lucide-react'
import {
  listarViagens,
  criarViagem,
  listarPassageirosViagem,
  alocarPassageiro,
} from '../../api/viagens'
import { listarLocais, listarPontosTratamento, listarHorarios, listarVeiculos } from '../../api/catalogos'
import { listarMotoristas } from '../../api/motoristas'
import { listarPacientes } from '../../api/pacientes'
import { useAuth } from '../../contexts/AuthContext'
import { formatDate } from '../../utils/formatters'
import { getErrorMessage } from '../../utils/errors'
import type { Viagem, Atendimento } from '../../types/viagem'
import type { Local, PontoTratamento, Horario, Veiculo } from '../../types/catalogo'
import type { Motorista } from '../../types/motorista'
import type { Paciente } from '../../types/paciente'
import { toast } from 'sonner'

export function getRelativeDateBadge(dataViagem: string): { label: string; className: string; fullDate: string } {
  if (!dataViagem) return { label: 'Data a definir', className: 'bg-gray-100 text-gray-600 border-gray-200', fullDate: '' }

  const now = new Date()
  now.setHours(0, 0, 0, 0)
  const todayTime = now.getTime()

  const [year, month, day] = dataViagem.split('-').map(Number)
  const targetDate = new Date(year, month - 1, day)
  targetDate.setHours(0, 0, 0, 0)
  const targetTime = targetDate.getTime()

  const diffDays = Math.round((targetTime - todayTime) / (1000 * 60 * 60 * 24))
  const formatted = formatDate(dataViagem)

  if (diffDays === 0) {
    return {
      label: 'Hoje',
      className: 'bg-emerald-50 text-emerald-700 border-emerald-200 font-bold',
      fullDate: formatted,
    }
  }
  if (diffDays === 1) {
    return {
      label: 'Amanhã',
      className: 'bg-blue-50 text-blue-700 border-blue-200 font-bold',
      fullDate: formatted,
    }
  }
  if (diffDays === -1) {
    return {
      label: 'Ontem',
      className: 'bg-gray-100 text-gray-600 border-gray-200',
      fullDate: formatted,
    }
  }
  if (diffDays > 1 && diffDays <= 7) {
    return {
      label: `Em ${diffDays} dias`,
      className: 'bg-purple-50 text-purple-700 border-purple-200 font-medium',
      fullDate: formatted,
    }
  }
  if (diffDays > 7) {
    return {
      label: formatted,
      className: 'bg-gray-50 text-gray-700 border-gray-200 font-medium',
      fullDate: formatted,
    }
  }
  return {
    label: `Há ${Math.abs(diffDays)} dias`,
    className: 'bg-gray-100 text-gray-500 border-gray-200',
    fullDate: formatted,
  }
}

export const ViagensAdminPage: React.FC = () => {
  const { user } = useAuth()
  const isSuperAdmin = user?.perfil === 'SUPER_ADMIN'

  const todayStr = new Date().toISOString().split('T')[0]
  const [selectedDate, setSelectedDate] = useState(todayStr)
  const [viewFilter, setViewFilter] = useState<'PROXIMAS' | 'HOJE' | 'SEMANA' | 'DATA'>('PROXIMAS')
  const [statusFilter, setStatusFilter] = useState<string>('TODOS')
  const [searchQuery, setSearchQuery] = useState('')

  const [viagens, setViagens] = useState<Viagem[]>([])
  const [isLoading, setIsLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)

  // Catalogs for creation
  const [locais, setLocais] = useState<Local[]>([])
  const [pontos, setPontos] = useState<PontoTratamento[]>([])
  const [horarios, setHorarios] = useState<Horario[]>([])
  const [veiculos, setVeiculos] = useState<Veiculo[]>([])
  const [motoristas, setMotoristas] = useState<Motorista[]>([])
  const [pacientes, setPacientes] = useState<Paciente[]>([])

  // Modal State: Create Trip
  const [isCreateOpen, setIsCreateOpen] = useState(false)
  const [isSubmittingTrip, setIsSubmittingTrip] = useState(false)
  const [tripForm, setTripForm] = useState({
    dataViagem: todayStr,
    horarioId: '',
    motoristaId: '',
    veiculoId: '',
    localOrigemId: '',
    pontoTratamentoDestinoId: '',
  })

  // Modal State: Passenger Allocation
  const [selectedViagem, setSelectedViagem] = useState<Viagem | null>(null)
  const [passageiros, setPassageiros] = useState<Atendimento[]>([])
  const [isPassengersModalOpen, setIsPassengersModalOpen] = useState(false)
  const [selectedPacienteId, setSelectedPacienteId] = useState('')
  const [isAllocating, setIsAllocating] = useState(false)

  const loadViagens = async () => {
    setIsLoading(true)
    setError(null)
    try {
      // Carrega todas as viagens para ordenar pelas mais próximas ao dia atual
      const data = await listarViagens()
      setViagens(data || [])
    } catch (err) {
      setError(getErrorMessage(err, 'Não foi possível carregar as viagens.'))
    } finally {
      setIsLoading(false)
    }
  }

  const loadCatalogs = async () => {
    try {
      const [l, p, h, v, m, pac] = await Promise.all([
        listarLocais().catch(() => []),
        listarPontosTratamento().catch(() => []),
        listarHorarios().catch(() => []),
        listarVeiculos().catch(() => []),
        isSuperAdmin ? listarMotoristas().catch(() => []) : Promise.resolve([]),
        listarPacientes().catch(() => []),
      ])
      setLocais(l || [])
      setPontos(p || [])
      setHorarios(h || [])
      setVeiculos(v || [])
      setMotoristas(m || [])
      setPacientes((pac || []).filter((item) => item.status === 'APROVADO'))
    } catch {
      // ignore
    }
  }

  useEffect(() => {
    loadViagens()
  }, [])

  useEffect(() => {
    loadCatalogs()
  }, [])

  // Ordenação inteligente: Mais próximas ao dia atual primeiro
  const sortedViagens = useMemo(() => {
    const now = new Date()
    now.setHours(0, 0, 0, 0)
    const todayTime = now.getTime()

    return [...viagens]
      .filter((v) => {
        // Status filter
        if (statusFilter !== 'TODOS' && v.status !== statusFilter) return false

        // View/Date filter
        const [y, m, d] = (v.dataViagem || '').split('-').map(Number)
        const vDate = new Date(y, m - 1, d)
        vDate.setHours(0, 0, 0, 0)
        const vTime = vDate.getTime()
        const diffDays = Math.round((vTime - todayTime) / (1000 * 60 * 60 * 24))

        if (viewFilter === 'HOJE' && diffDays !== 0) return false
        if (viewFilter === 'SEMANA' && (diffDays < 0 || diffDays > 7)) return false
        if (viewFilter === 'DATA' && v.dataViagem !== selectedDate) return false

        // Search query
        if (searchQuery.trim()) {
          const q = searchQuery.toLowerCase().trim()
          const matches =
            (v.codigoViagem && v.codigoViagem.toLowerCase().includes(q)) ||
            (v.motoristaNome && v.motoristaNome.toLowerCase().includes(q)) ||
            (v.localOrigemNome && v.localOrigemNome.toLowerCase().includes(q)) ||
            (v.pontoTratamentoDestinoNome && v.pontoTratamentoDestinoNome.toLowerCase().includes(q)) ||
            (v.veiculoPlaca && v.veiculoPlaca.toLowerCase().includes(q)) ||
            (v.veiculoModelo && v.veiculoModelo.toLowerCase().includes(q))
          if (!matches) return false
        }

        return true
      })
      .sort((a, b) => {
        const [ya, ma, da] = (a.dataViagem || '').split('-').map(Number)
        const [yb, mb, db] = (b.dataViagem || '').split('-').map(Number)
        const timeA = new Date(ya, ma - 1, da).getTime() || 0
        const timeB = new Date(yb, mb - 1, db).getTime() || 0

        const isFutureOrTodayA = timeA >= todayTime
        const isFutureOrTodayB = timeB >= todayTime

        // 1. Viagens futuras e de hoje aparecem primeiro, em ordem crescente (mais próximas de hoje no topo)
        if (isFutureOrTodayA && !isFutureOrTodayB) return -1
        if (!isFutureOrTodayA && isFutureOrTodayB) return 1

        if (isFutureOrTodayA && isFutureOrTodayB) {
          if (timeA !== timeB) return timeA - timeB
        } else {
          // 2. Viagens passadas: a mais recente (mais perto de hoje) vem antes
          if (timeA !== timeB) return timeB - timeA
        }

        // 3. Desempate por horário de saída
        const horaA = a.horarioSaida || ''
        const horaB = b.horarioSaida || ''
        if (horaA !== horaB) return horaA.localeCompare(horaB)

        return b.id - a.id
      })
  }, [viagens, viewFilter, selectedDate, statusFilter, searchQuery])

  const handleCreateTrip = async (e: React.FormEvent) => {
    e.preventDefault()
    setIsSubmittingTrip(true)
    try {
      const novaViagem = await criarViagem({
        dataViagem: tripForm.dataViagem,
        horarioId: parseInt(tripForm.horarioId, 10),
        motoristaId: parseInt(tripForm.motoristaId, 10),
        veiculoId: parseInt(tripForm.veiculoId, 10),
        localOrigemId: parseInt(tripForm.localOrigemId, 10),
        pontoTratamentoDestinoId: parseInt(tripForm.pontoTratamentoDestinoId, 10),
      })
      setViagens((prev) => [novaViagem, ...prev])
      toast.success('Viagem programada com sucesso.')
      setIsCreateOpen(false)
    } catch (err) {
      toast.error(getErrorMessage(err, 'Erro ao criar viagem. Verifique as disponibilidades.'))
    } finally {
      setIsSubmittingTrip(false)
    }
  }

  const handleOpenPassengers = async (viagem: Viagem) => {
    setSelectedViagem(viagem)
    setIsPassengersModalOpen(true)
    try {
      const pass = await listarPassageirosViagem(viagem.id)
      setPassageiros(pass || [])
    } catch {
      toast.error('Erro ao carregar lista de passageiros.')
    }
  }

  const handleAllocatePassenger = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!selectedViagem || !selectedPacienteId) return
    setIsAllocating(true)
    try {
      const atendimento = await alocarPassageiro(selectedViagem.id, parseInt(selectedPacienteId, 10))
      setPassageiros((prev) => [...prev, atendimento])
      toast.success(`Paciente alocado com sucesso! Código de Embarque: ${atendimento.codigoEmbarque || '-'}`)
      setSelectedPacienteId('')
      loadViagens()
    } catch (err) {
      toast.error(getErrorMessage(err, 'Não foi possível alocar o paciente nesta viagem.'))
    } finally {
      setIsAllocating(false)
    }
  }

  return (
    <div className="space-y-6">
      <PageHeader
        title="Viagens & Despacho Logístico"
        subtitle="Agendamento de rotas de saúde, acompanhamento por proximidade de data e alocação de passageiros."
        badge={
          <span className="text-xs font-semibold px-2.5 py-0.5 rounded-full bg-blue-50 text-blue-700">
            {sortedViagens.length} {sortedViagens.length === 1 ? 'Viagem' : 'Viagens'}
          </span>
        }
        actions={
          <div className="flex items-center gap-2">
            <Button
              variant="outline"
              size="sm"
              onClick={loadViagens}
              isLoading={isLoading}
              leftIcon={<RefreshCw className="w-3.5 h-3.5" />}
            >
              Atualizar
            </Button>
            {isSuperAdmin && (
              <Button
                variant="primary"
                size="sm"
                onClick={() => setIsCreateOpen(true)}
                leftIcon={<Plus className="w-4 h-4" />}
                className="bg-blue-600 hover:bg-blue-700"
              >
                Programar Viagem
              </Button>
            )}
          </div>
        }
      />

      {error && (
        <div className="p-3.5 rounded-lg bg-amber-50 border border-amber-200 text-amber-800 text-xs flex items-center gap-2">
          <AlertCircle className="w-4 h-4 text-amber-600 shrink-0" />
          <span>{error}</span>
        </div>
      )}

      {/* Filter and Date selector bar */}
      <Card className="p-4 border border-gray-200 space-y-3">
        <div className="flex flex-col lg:flex-row items-stretch lg:items-center justify-between gap-4">
          <div className="w-full lg:w-80">
            <Input
              placeholder="Buscar por código, motorista, destino, placa..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              leftIcon={<Search className="w-4 h-4 text-gray-400" />}
            />
          </div>

          <div className="flex flex-wrap items-center justify-between lg:justify-end gap-2.5">
            {/* View filter buttons */}
            <div className="flex items-center gap-1.5 overflow-x-auto pb-1 sm:pb-0">
              {[
                { id: 'PROXIMAS', label: 'Mais próximas' },
                { id: 'HOJE', label: 'Hoje' },
                { id: 'SEMANA', label: 'Próximos 7 dias' },
                { id: 'DATA', label: 'Por data' },
              ].map((tab) => (
                <button
                  key={tab.id}
                  onClick={() => setViewFilter(tab.id as any)}
                  type="button"
                  className={`px-3 py-1.5 rounded-lg text-xs font-semibold cursor-pointer transition-all shrink-0 ${
                    viewFilter === tab.id
                      ? 'bg-blue-600 text-white shadow-xs'
                      : 'bg-gray-100 text-gray-600 hover:bg-gray-200'
                  }`}
                >
                  {tab.label}
                </button>
              ))}
            </div>

            {/* If specific date selected */}
            {viewFilter === 'DATA' && (
              <div className="flex items-center gap-1.5 animate-in fade-in duration-100">
                <Calendar className="w-4 h-4 text-blue-600" />
                <Input
                  type="date"
                  value={selectedDate}
                  onChange={(e) => setSelectedDate(e.target.value)}
                  className="w-40 py-1 text-xs"
                />
              </div>
            )}

            {/* Status filter */}
            <div className="flex items-center gap-1.5 shrink-0">
              <span className="text-xs text-gray-500 font-medium">Status:</span>
              <select
                value={statusFilter}
                onChange={(e) => setStatusFilter(e.target.value)}
                className="text-xs rounded-lg border border-gray-200 bg-white px-2.5 py-1.5 font-medium text-gray-700 focus:outline-none focus:ring-1 focus:ring-blue-500 cursor-pointer"
              >
                <option value="TODOS">Todos os status</option>
                <option value="PROGRAMADA">Programada</option>
                <option value="EM_ANDAMENTO">Em Andamento</option>
                <option value="CONCLUIDA">Concluída</option>
                <option value="CANCELADA">Cancelada</option>
              </select>
            </div>
          </div>
        </div>
      </Card>

      {/* Viagens Grid / List */}
      {isLoading ? (
        <Card className="space-y-4 p-6">
          <Skeleton className="h-10 w-full" />
          <Skeleton className="h-20 w-full" />
          <Skeleton className="h-20 w-full" />
        </Card>
      ) : sortedViagens.length === 0 ? (
        <EmptyState
          icon={<Route className="w-7 h-7" />}
          title="Nenhuma viagem encontrada"
          description={
            searchQuery || viewFilter !== 'PROXIMAS' || statusFilter !== 'TODOS'
              ? 'Tente ajustar os filtros ou o termo de busca para visualizar outras viagens.'
              : isSuperAdmin
              ? 'Clique em "Programar Viagem" para criar uma nova escala com motorista e veículo.'
              : 'As viagens programadas pela central de regulação aparecerão aqui.'
          }
          action={
            isSuperAdmin ? (
              <Button
                variant="primary"
                size="sm"
                onClick={() => setIsCreateOpen(true)}
                leftIcon={<Plus className="w-4 h-4" />}
                className="bg-blue-600 hover:bg-blue-700"
              >
                Programar Primeira Viagem
              </Button>
            ) : undefined
          }
        />
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {sortedViagens.map((v) => {
            const dateBadge = getRelativeDateBadge(v.dataViagem)
            return (
              <Card key={v.id} className="p-5 space-y-4 border border-gray-200 hover:border-blue-300 transition-all">
                <div className="flex items-start justify-between gap-2">
                  <div className="space-y-1">
                    <div className="flex items-center gap-2 flex-wrap">
                      <span className="font-mono text-xs font-bold px-2 py-0.5 rounded bg-gray-100 text-gray-800 border border-gray-200">
                        {v.codigoViagem || `VG-${v.id}`}
                      </span>
                      <span
                        className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs border ${dateBadge.className}`}
                      >
                        {dateBadge.label}
                      </span>
                    </div>

                    <div className="flex items-center gap-2 text-gray-900 font-bold text-base pt-0.5">
                      <Clock className="w-4 h-4 text-blue-600 shrink-0" />
                      <span>{v.horarioSaida || 'Horário a definir'}</span>
                      <span className="text-xs font-normal text-gray-500">
                        ({v.turno || 'MATUTINO'}) • {dateBadge.fullDate}
                      </span>
                    </div>
                  </div>
                  <StatusBadge status={v.status} />
                </div>

                {/* Origin -> Destination */}
                <div className="space-y-2 text-xs bg-gray-50 p-3 rounded-lg border border-gray-100">
                  <div className="flex items-center gap-2">
                    <MapPin className="w-3.5 h-3.5 text-blue-600 shrink-0" />
                    <span className="text-gray-500 font-medium">Origem:</span>
                    <strong className="text-gray-800">{v.localOrigemNome || `Local #${v.localOrigemId}`}</strong>
                  </div>
                  <div className="flex items-center gap-2">
                    <Hospital className="w-3.5 h-3.5 text-teal-600 shrink-0" />
                    <span className="text-gray-500 font-medium">Destino:</span>
                    <strong className="text-gray-800">
                      {v.pontoTratamentoDestinoNome || `Destino #${v.pontoTratamentoDestinoId}`}
                    </strong>
                  </div>
                </div>

                {/* Driver & Vehicle */}
                <div className="grid grid-cols-2 gap-2 text-xs text-gray-600 pt-1">
                  <div className="flex items-center gap-1.5 truncate">
                    <UserCheck className="w-3.5 h-3.5 text-gray-400 shrink-0" />
                    <span className="truncate">{v.motoristaNome || `Motorista #${v.motoristaId}`}</span>
                  </div>
                  <div className="flex items-center gap-1.5 justify-end font-mono">
                    <Car className="w-3.5 h-3.5 text-gray-400 shrink-0" />
                    <span>{v.veiculoPlaca || v.veiculoModelo || `Veículo #${v.veiculoId}`}</span>
                  </div>
                </div>

                {/* Footer action: Alocar / Passageiros */}
                <div className="pt-3 border-t border-gray-100 flex items-center justify-between">
                  <span className="text-xs font-semibold text-gray-700">
                    Ocupação: <strong>{v.vagasOcupadas || 0} / {v.vagasTotais} vagas</strong>
                  </span>
                  <Button
                    variant="primary"
                    size="sm"
                    onClick={() => handleOpenPassengers(v)}
                    leftIcon={<Users className="w-3.5 h-3.5" />}
                    className="bg-blue-600 hover:bg-blue-700"
                  >
                    Gerenciar Passageiros
                  </Button>
                </div>
              </Card>
            )
          })}
        </div>
      )}

      {/* Modal: Create Trip */}
      <Modal
        isOpen={isCreateOpen}
        onClose={() => setIsCreateOpen(false)}
        title="Programar Nova Viagem"
        description="Defina os parâmetros logísticos, motorista e destino de saúde para a rota."
        size="lg"
        footer={
          <>
            <Button variant="outline" size="sm" onClick={() => setIsCreateOpen(false)} disabled={isSubmittingTrip}>
              Cancelar
            </Button>
            <Button
              variant="primary"
              size="sm"
              type="submit"
              form="create-trip-form"
              isLoading={isSubmittingTrip}
              className="bg-blue-600 hover:bg-blue-700"
            >
              Criar Viagem
            </Button>
          </>
        }
      >
        <form id="create-trip-form" onSubmit={handleCreateTrip} className="space-y-4 text-left">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <Input
                type="date"
                label="Data da Viagem"
                required
                value={tripForm.dataViagem}
                onChange={(e) => setTripForm({ ...tripForm, dataViagem: e.target.value })}
              />
            </div>

            <div>
              <Select
                label="Horário / Turno de Saída"
                required
                placeholder="Selecione um horário"
                value={tripForm.horarioId}
                onChange={(e) => setTripForm({ ...tripForm, horarioId: e.target.value })}
              >
                {horarios.map((h) => (
                  <option key={h.id} value={h.id}>
                    {h.horarioSaida} - {h.turno} ({h.descricao || 'Saída'})
                  </option>
                ))}
              </Select>
            </div>

            <div>
              <Select
                label="Ponto de Origem / Embarque"
                required
                placeholder="Selecione o local de partida"
                value={tripForm.localOrigemId}
                onChange={(e) => setTripForm({ ...tripForm, localOrigemId: e.target.value })}
              >
                {locais.map((l) => (
                  <option key={l.id} value={l.id}>
                    {l.nome} ({l.cidade || 'Local'})
                  </option>
                ))}
              </Select>
            </div>

            <div>
              <Select
                label="Destino de Saúde (Hospital / Clínica)"
                required
                placeholder="Selecione o destino"
                value={tripForm.pontoTratamentoDestinoId}
                onChange={(e) => setTripForm({ ...tripForm, pontoTratamentoDestinoId: e.target.value })}
              >
                {pontos.map((p) => (
                  <option key={p.id} value={p.id}>
                    {p.nome} - {p.tipoUnidade}
                  </option>
                ))}
              </Select>
            </div>

            <div>
              <Select
                label="Motorista Escalado"
                required
                placeholder="Selecione o motorista"
                value={tripForm.motoristaId}
                onChange={(e) => setTripForm({ ...tripForm, motoristaId: e.target.value })}
              >
                {motoristas.map((m) => (
                  <option key={m.id} value={m.id}>
                    {m.nome} (CNH Cat. {m.cnhCategoria})
                  </option>
                ))}
              </Select>
            </div>

            <div>
              <Select
                label="Veículo Designado"
                required
                placeholder="Selecione o veículo"
                value={tripForm.veiculoId}
                onChange={(e) => setTripForm({ ...tripForm, veiculoId: e.target.value })}
              >
                {veiculos.map((v) => (
                  <option key={v.id} value={v.id}>
                    {v.modelo} - Placa: {v.placa} ({v.capacidadePassageiros} lugares)
                  </option>
                ))}
              </Select>
            </div>
          </div>
        </form>
      </Modal>

      {/* Modal: Manage Passengers & Boarding Codes */}
      {selectedViagem && (
        <Modal
          isOpen={isPassengersModalOpen}
          onClose={() => setIsPassengersModalOpen(false)}
          title={`Passageiros da Viagem ${selectedViagem.codigoViagem || `#${selectedViagem.id}`}`}
          description="Alocação de pacientes autorizados e visualização do código de embarque gerado."
          size="lg"
          footer={
            <Button variant="outline" size="sm" onClick={() => setIsPassengersModalOpen(false)}>
              Fechar
            </Button>
          }
        >
          <div className="space-y-6 text-left">
            {/* Allocation Form for Staff */}
            <Card className="p-4 bg-gray-50 border-gray-200">
              <h4 className="text-xs font-bold text-gray-800 uppercase tracking-wider mb-3">
                Alocar Paciente Aprovado nesta Viagem
              </h4>
              <form onSubmit={handleAllocatePassenger} className="flex flex-col sm:flex-row items-center gap-3">
                <div className="flex-1 w-full">
                  <Select
                    placeholder="Selecione um paciente aprovado"
                    required
                    value={selectedPacienteId}
                    onChange={(e) => setSelectedPacienteId(e.target.value)}
                  >
                    {pacientes.map((p) => (
                      <option key={p.id} value={p.id}>
                        {p.nomeCompleto} ({p.bairro || 'Sem bairro'} • CPF: {p.cpfMascarado})
                      </option>
                    ))}
                  </Select>
                </div>
                <Button
                  type="submit"
                  variant="primary"
                  size="md"
                  isLoading={isAllocating}
                  leftIcon={<UserPlus className="w-4 h-4" />}
                  className="w-full sm:w-auto bg-blue-600 hover:bg-blue-700 shrink-0"
                >
                  Alocar Paciente
                </Button>
              </form>
            </Card>

            {/* List of allocated passengers */}
            <div className="space-y-3">
              <div className="flex items-center justify-between">
                <span className="text-xs font-bold text-gray-700 uppercase tracking-wider">
                  Passageiros Confirmados ({passageiros.length})
                </span>
                <span className="text-xs text-gray-500 font-medium">
                  {selectedViagem.vagasTotais - passageiros.length} vagas restantes
                </span>
              </div>

              {passageiros.length === 0 ? (
                <div className="p-6 rounded-xl border border-dashed border-gray-200 text-center text-gray-500 text-xs">
                  Nenhum paciente alocado nesta viagem até o momento.
                </div>
              ) : (
                <div className="divide-y divide-gray-100 border border-gray-200 rounded-xl overflow-hidden">
                  {passageiros.map((atendimento) => (
                    <div
                      key={atendimento.id}
                      className="p-3.5 bg-white flex flex-col sm:flex-row sm:items-center justify-between gap-3 hover:bg-gray-50 transition-colors"
                    >
                      <div>
                        <div className="flex items-center gap-2">
                          <span className="font-bold text-gray-900 text-sm">
                            {atendimento.pacienteNome || `Paciente #${atendimento.pacienteId}`}
                          </span>
                          <StatusBadge status={atendimento.status} />
                        </div>
                        <p className="text-[11px] text-gray-500 mt-0.5">
                          {atendimento.pacienteBairro ? `Bairro: ${atendimento.pacienteBairro}` : ''}
                        </p>
                      </div>

                      {/* Boarding Code Display for Staff */}
                      <div className="flex items-center gap-3">
                        <div className="p-2 px-3 rounded-xl bg-blue-50 border border-blue-200 text-blue-900 flex items-center gap-2">
                          <KeyRound className="w-4 h-4 text-blue-700" />
                          <div>
                            <span className="text-[9px] uppercase font-bold text-blue-700 block">
                              Código de Embarque
                            </span>
                            <span className="font-mono font-black text-sm tracking-wider text-blue-950">
                              {atendimento.codigoEmbarque || 'GERADO'}
                            </span>
                          </div>
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>
        </Modal>
      )}
    </div>
  )
}
