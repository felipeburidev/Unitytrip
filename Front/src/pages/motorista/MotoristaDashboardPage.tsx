import React, { useState, useEffect } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { PageHeader } from '../../components/layout/PageHeader'
import { QuickStatsCard } from '../../components/layout/QuickStatsCard'
import { Card, CardHeader, CardTitle, CardDescription } from '../../components/ui/Card'
import { Button } from '../../components/ui/Button'
import { StatusBadge } from '../../components/feedback/StatusBadge'
import { EmptyState } from '../../components/feedback/EmptyState'
import { Skeleton } from '../../components/ui/Skeleton'
import { ConfirmModal } from '../../components/feedback/ConfirmModal'
import { Modal } from '../../components/ui/Modal'
import { Input } from '../../components/ui/Input'
import { Select } from '../../components/ui/Select'
import { Checkbox } from '../../components/ui/Checkbox'
import {
  Car,
  Route,
  DollarSign,
  Clock,
  Play,
  CheckCircle,
  MapPin,
  Hospital,
  ShieldCheck,
  RefreshCw,
  AlertCircle,
  AlertTriangle,
  Users,
  Plus,
  ArrowRight,
  CheckCircle2,
} from 'lucide-react'
import {
  listarMinhasViagens,
  iniciarViagem,
  finalizarViagem,
  obterGanhosMotorista,
} from '../../api/viagens'
import { obterMeuPerfilMotorista, cadastrarVeiculoMotorista } from '../../api/motoristas'
import { useAuth } from '../../contexts/AuthContext'
import { formatCurrency, formatDate } from '../../utils/formatters'
import { getErrorMessage } from '../../utils/errors'
import type { Viagem } from '../../types/viagem'
import type { Motorista } from '../../types/motorista'
import type { TipoVeiculo } from '../../types/catalogo'
import { toast } from 'sonner'

export const MotoristaDashboardPage: React.FC = () => {
  const { user } = useAuth()
  const navigate = useNavigate()

  const todayStr = new Date().toISOString().split('T')[0]
  const [selectedDate, setSelectedDate] = useState<string>(todayStr)
  const [filterMode, setFilterMode] = useState<'HOJE' | 'TODAS' | 'DATA'>('HOJE')

  const [perfil, setPerfil] = useState<Motorista | null>(null)
  const [viagens, setViagens] = useState<Viagem[]>([])
  const [totalGanhos, setTotalGanhos] = useState<number>(0)
  const [isLoading, setIsLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)

  // Actions states
  const [viagemToStart, setViagemToStart] = useState<Viagem | null>(null)
  const [viagemToEnd, setViagemToEnd] = useState<Viagem | null>(null)
  const [isActionLoading, setIsActionLoading] = useState(false)

  // Vehicle Modal State
  const [isVehicleModalOpen, setIsVehicleModalOpen] = useState(false)
  const [isSubmittingVehicle, setIsSubmittingVehicle] = useState(false)
  const [vehicleForm, setVehicleForm] = useState({
    modelo: '',
    placa: '',
    capacidadePassageiros: 15,
    tipoVeiculo: 'VAN' as TipoVeiculo,
    acessibilidade: true,
  })

  const loadDashboard = async () => {
    setIsLoading(true)
    setError(null)
    try {
      const dataParam = filterMode === 'HOJE' ? todayStr : filterMode === 'DATA' ? selectedDate : undefined

      const [perfilData, viagensData, ganhosData] = await Promise.all([
        obterMeuPerfilMotorista().catch(() => null),
        listarMinhasViagens(dataParam).catch(() => []),
        obterGanhosMotorista().catch(() => ({ totalRepasses: 0 })),
      ])

      setPerfil(perfilData)
      setViagens(viagensData || [])
      setTotalGanhos(typeof ganhosData === 'number' ? ganhosData : ganhosData.totalRepasses || 0)
    } catch (err) {
      setError(getErrorMessage(err, 'Não foi possível carregar as informações do seu painel.'))
    } finally {
      setIsLoading(false)
    }
  }

  useEffect(() => {
    loadDashboard()
  }, [filterMode, selectedDate])

  const handleStartTrip = async () => {
    if (!viagemToStart) return
    setIsActionLoading(true)
    try {
      const updated = await iniciarViagem(viagemToStart.id)
      setViagens((prev) =>
        prev.map((v) => (v.id === updated.id ? { ...v, status: 'EM_ANDAMENTO' } : v))
      )
      toast.success('Viagem iniciada com sucesso! Boa viagem.')
      setViagemToStart(null)
    } catch (err: any) {
      if (err?.response?.status === 409) {
        toast.error('Esta viagem já foi iniciada ou não está em estado para início.')
      } else if (err?.response?.status === 403) {
        toast.error('Você não tem permissão para operar esta rota.')
      } else {
        toast.error(getErrorMessage(err, 'Não foi possível iniciar a viagem.'))
      }
    } finally {
      setIsActionLoading(false)
    }
  }

  const handleEndTrip = async () => {
    if (!viagemToEnd) return
    setIsActionLoading(true)
    try {
      const updated = await finalizarViagem(viagemToEnd.id)
      setViagens((prev) =>
        prev.map((v) => (v.id === updated.id ? { ...v, status: 'CONCLUIDA' } : v))
      )
      toast.success('Viagem finalizada com sucesso. Repasses calculados!')
      setViagemToEnd(null)
      loadDashboard()
    } catch (err: any) {
      if (err?.response?.status === 409) {
        toast.error('Não é possível finalizar a rota antes de validar ou registrar falta para todos os passageiros.')
      } else if (err?.response?.status === 403) {
        toast.error('Acesso negado para finalizar esta viagem.')
      } else {
        toast.error(getErrorMessage(err, 'Não foi possível finalizar a viagem.'))
      }
    } finally {
      setIsActionLoading(false)
    }
  }

  const handleCreateVehicle = async (e: React.FormEvent) => {
    e.preventDefault()
    setIsSubmittingVehicle(true)
    try {
      await cadastrarVeiculoMotorista({
        modelo: vehicleForm.modelo.trim(),
        placa: vehicleForm.placa.trim().toUpperCase(),
        capacidadePassageiros: Number(vehicleForm.capacidadePassageiros),
        tipoVeiculo: vehicleForm.tipoVeiculo,
        acessibilidade: vehicleForm.acessibilidade,
      })
      toast.success('Veículo cadastrado e definido como seu padrão com sucesso!')
      setIsVehicleModalOpen(false)
      loadDashboard()
    } catch (err) {
      toast.error(getErrorMessage(err, 'Erro ao cadastrar veículo.'))
    } finally {
      setIsSubmittingVehicle(false)
    }
  }

  const hasVehicle = perfil?.veiculoPadraoId != null

  return (
    <div className="space-y-6">
      <PageHeader
        title={`Olá, ${user?.nome?.split(' ')[0] || 'Motorista'}`}
        subtitle="Seu painel operacional de transporte em saúde."
        actions={
          <Button
            variant="outline"
            size="sm"
            onClick={loadDashboard}
            isLoading={isLoading}
            leftIcon={<RefreshCw className="w-3.5 h-3.5" />}
          >
            Atualizar
          </Button>
        }
      />

      {error && (
        <div className="p-3.5 rounded-lg bg-red-50 border border-red-200 text-red-800 text-xs flex items-center gap-2">
          <AlertCircle className="w-4 h-4 text-red-600 shrink-0" />
          <span>{error}</span>
        </div>
      )}

      {/* Warning: Veículo Padrão Pendente */}
      {!isLoading && perfil && !hasVehicle && (
        <div className="p-4 rounded-xl bg-amber-50 border border-amber-200 text-amber-900 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div className="flex items-start gap-3">
            <AlertTriangle className="w-5 h-5 text-amber-600 shrink-0 mt-0.5" />
            <div>
              <h4 className="text-xs font-bold uppercase tracking-wider text-amber-800">
                Veículo Padrão Não Configurado
              </h4>
              <p className="text-xs text-amber-700 mt-0.5 leading-relaxed">
                Você não receberá viagens por agendamento automático até vincular um automóvel padrão à sua conta. Cadastre seu veículo para liberar novas escalas.
              </p>
            </div>
          </div>
          <Button
            variant="primary"
            size="sm"
            onClick={() => setIsVehicleModalOpen(true)}
            leftIcon={<Car className="w-3.5 h-3.5" />}
            className="bg-amber-600 hover:bg-amber-700 shrink-0 text-xs"
          >
            Cadastrar Veículo Agora
          </Button>
        </div>
      )}

      {/* Driver Stats */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        {isLoading ? (
          <>
            <Skeleton className="h-28" />
            <Skeleton className="h-28" />
            <Skeleton className="h-28" />
          </>
        ) : (
          <>
            <QuickStatsCard
              title="Viagens Escaladas"
              value={viagens.length}
              icon={<Route className="w-5 h-5" />}
              description={filterMode === 'HOJE' ? 'Escalas para hoje' : 'Escalas filtradas'}
              variant="blue"
              onClick={() => {}}
            />
            <QuickStatsCard
              title="Ganhos Acumulados"
              value={formatCurrency(totalGanhos)}
              icon={<DollarSign className="w-5 h-5" />}
              description="Repasses por passageiros embarcados"
              variant="emerald"
              onClick={() => navigate('/motorista/ganhos')}
            />
            <div className="bg-white border border-gray-200 rounded-xl p-4 space-y-1.5 flex flex-col justify-between">
              <div className="flex items-center justify-between">
                <span className="text-xs font-medium text-gray-500">Status da Habilitação</span>
                <ShieldCheck className="w-4 h-4 text-emerald-600" />
              </div>
              <div>
                <p className="text-sm font-bold text-gray-900">
                  {perfil?.cnhCategoria ? `CNH Cat. ${perfil.cnhCategoria}` : 'Motorista Credenciado'}
                </p>
                <p className="text-[11px] text-gray-500">
                  {perfil?.cnhValidade ? `Validade: ${formatDate(perfil.cnhValidade)}` : 'Documentação Aprovada'}
                </p>
              </div>
            </div>
          </>
        )}
      </div>

      {/* Trips of the Day / Selected Filter */}
      <div className="space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div>
            <h3 className="text-sm font-bold text-gray-900">
              {filterMode === 'HOJE' ? 'Suas Viagens de Hoje' : 'Suas Viagens'}
            </h3>
            <p className="text-xs text-gray-500">
              Acompanhe suas rotas, valide embarques e realize o transporte dos passageiros.
            </p>
          </div>

          <div className="flex items-center gap-2">
            <div className="flex items-center gap-1 bg-gray-100 p-1 rounded-lg">
              <button
                type="button"
                onClick={() => setFilterMode('HOJE')}
                className={`px-2.5 py-1 rounded-md text-xs font-semibold transition-all ${
                  filterMode === 'HOJE'
                    ? 'bg-white text-blue-700 shadow-xs'
                    : 'text-gray-600 hover:text-gray-900'
                }`}
              >
                Hoje (Padrão)
              </button>
              <button
                type="button"
                onClick={() => setFilterMode('TODAS')}
                className={`px-2.5 py-1 rounded-md text-xs font-semibold transition-all ${
                  filterMode === 'TODAS'
                    ? 'bg-white text-blue-700 shadow-xs'
                    : 'text-gray-600 hover:text-gray-900'
                }`}
              >
                Todas
              </button>
              <button
                type="button"
                onClick={() => setFilterMode('DATA')}
                className={`px-2.5 py-1 rounded-md text-xs font-semibold transition-all ${
                  filterMode === 'DATA'
                    ? 'bg-white text-blue-700 shadow-xs'
                    : 'text-gray-600 hover:text-gray-900'
                }`}
              >
                Por data
              </button>
            </div>

            {filterMode === 'DATA' && (
              <Input
                type="date"
                value={selectedDate}
                onChange={(e) => setSelectedDate(e.target.value)}
                className="w-36 py-1 text-xs"
              />
            )}
          </div>
        </div>

        {isLoading ? (
          <Card className="space-y-4 p-6">
            <Skeleton className="h-16 w-full" />
            <Skeleton className="h-16 w-full" />
          </Card>
        ) : viagens.length === 0 ? (
          <EmptyState
            icon={<Car className="w-7 h-7" />}
            title={filterMode === 'HOJE' ? 'Nenhuma viagem escalada para hoje' : 'Nenhuma viagem encontrada'}
            description="Quando a central de regulação designar uma rota para o seu veículo, ela aparecerá aqui com os horários e pontos de embarque."
          />
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {viagens.map((v) => (
              <Card key={v.id} className="p-5 space-y-4 border border-gray-200 hover:border-blue-300 transition-all">
                <div className="flex items-start justify-between">
                  <div>
                    <span className="font-mono text-xs font-bold px-2 py-0.5 rounded bg-gray-100 text-gray-800 border border-gray-200">
                      {v.codigoViagem || `VG-${v.id}`}
                    </span>
                    <div className="flex items-center gap-1.5 text-gray-900 font-bold text-base mt-1">
                      <Clock className="w-4 h-4 text-blue-600" />
                      <span>{v.horarioSaida || 'Horário programado'}</span>
                      <span className="text-xs font-semibold text-gray-500">({v.turno || 'MATUTINO'})</span>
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

                {/* Actions */}
                <div className="pt-3 border-t border-gray-100 flex flex-wrap items-center justify-between gap-2">
                  <Link to={`/motorista/viagens/${v.id}`}>
                    <Button
                      variant="primary"
                      size="sm"
                      leftIcon={<Users className="w-3.5 h-3.5" />}
                      className="bg-blue-600 hover:bg-blue-700"
                    >
                      Ver Passageiros
                    </Button>
                  </Link>

                  <div className="flex items-center gap-2">
                    {v.status === 'PROGRAMADA' && (
                      <Button
                        variant="success"
                        size="sm"
                        onClick={() => setViagemToStart(v)}
                        leftIcon={<Play className="w-3.5 h-3.5" />}
                      >
                        Iniciar Viagem
                      </Button>
                    )}
                    {v.status === 'EM_ANDAMENTO' && (
                      <Button
                        variant="destructive"
                        size="sm"
                        onClick={() => setViagemToEnd(v)}
                        leftIcon={<CheckCircle className="w-3.5 h-3.5" />}
                      >
                        Finalizar Viagem
                      </Button>
                    )}
                  </div>
                </div>
              </Card>
            ))}
          </div>
        )}
      </div>

      {/* Confirmation modal for Start Trip */}
      <ConfirmModal
        isOpen={!!viagemToStart}
        onClose={() => setViagemToStart(null)}
        onConfirm={handleStartTrip}
        title="Iniciar Viagem de Saúde"
        description={`Deseja iniciar a rota ${viagemToStart?.codigoViagem || `#${viagemToStart?.id}`}? O status mudará para EM ANDAMENTO e os pacientes receberão o aviso de início.`}
        confirmText="Iniciar Viagem"
        variant="success"
        isLoading={isActionLoading}
      />

      {/* Confirmation modal for End Trip */}
      <ConfirmModal
        isOpen={!!viagemToEnd}
        onClose={() => setViagemToEnd(null)}
        onConfirm={handleEndTrip}
        title="Finalizar Viagem"
        description={`Deseja concluir a viagem ${viagemToEnd?.codigoViagem || `#${viagemToEnd?.id}`}? Os repasses dos passageiros validados por código serão computados.`}
        confirmText="Finalizar Rota"
        variant="primary"
        isLoading={isActionLoading}
      />

      {/* Modal: Register Vehicle */}
      <Modal
        isOpen={isVehicleModalOpen}
        onClose={() => setIsVehicleModalOpen(false)}
        title="Cadastrar Veículo Padrão"
        description="Cadastre as informações do veículo que você utilizará nas rotas de saúde."
        size="md"
        footer={
          <>
            <Button
              variant="outline"
              size="sm"
              onClick={() => setIsVehicleModalOpen(false)}
              disabled={isSubmittingVehicle}
            >
              Cancelar
            </Button>
            <Button
              variant="primary"
              size="sm"
              type="submit"
              form="create-vehicle-form"
              isLoading={isSubmittingVehicle}
              className="bg-blue-600 hover:bg-blue-700"
            >
              Salvar Veículo Padrão
            </Button>
          </>
        }
      >
        <form id="create-vehicle-form" onSubmit={handleCreateVehicle} className="space-y-4 text-left">
          <div>
            <Input
              label="Modelo do Veículo"
              placeholder="Ex: Renault Master L3H2"
              required
              value={vehicleForm.modelo}
              onChange={(e) => setVehicleForm({ ...vehicleForm, modelo: e.target.value })}
            />
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <Input
                label="Placa do Veículo"
                placeholder="ABC-1D23"
                required
                value={vehicleForm.placa}
                onChange={(e) => setVehicleForm({ ...vehicleForm, placa: e.target.value.toUpperCase() })}
              />
            </div>
            <div>
              <Input
                type="number"
                label="Capacidade (Passageiros)"
                required
                min={1}
                max={60}
                value={vehicleForm.capacidadePassageiros}
                onChange={(e) =>
                  setVehicleForm({ ...vehicleForm, capacidadePassageiros: Number(e.target.value) })
                }
              />
            </div>
          </div>

          <div>
            <Select
              label="Tipo de Veículo"
              required
              value={vehicleForm.tipoVeiculo}
              onChange={(e) =>
                setVehicleForm({ ...vehicleForm, tipoVeiculo: e.target.value as TipoVeiculo })
              }
            >
              <option value="VAN">Van Executiva / Passageiros</option>
              <option value="MICRO_ONIBUS">Micro-ônibus</option>
              <option value="ONIBUS">Ônibus Convencional</option>
              <option value="AMBULANCIA_ELETIVA">Ambulância Simples / Eletiva</option>
              <option value="CARRO_PASSEIO">Carro de Passeio / Sedan</option>
            </Select>
          </div>

          <div>
            <Checkbox
              label="Acessibilidade para Cadeirantes"
              description="Possui rampa de acesso, elevador ou adaptação para cadeira de rodas"
              checked={vehicleForm.acessibilidade}
              onChange={(e) => setVehicleForm({ ...vehicleForm, acessibilidade: e.target.checked })}
            />
          </div>
        </form>
      </Modal>
    </div>
  )
}
