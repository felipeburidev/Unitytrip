import React, { useState, useEffect } from 'react'
import { useParams, useNavigate, Link } from 'react-router-dom'
import { PageHeader } from '../../components/layout/PageHeader'
import { Card, CardHeader, CardTitle, CardDescription } from '../../components/ui/Card'
import { Input } from '../../components/ui/Input'
import { Button } from '../../components/ui/Button'
import { Modal } from '../../components/ui/Modal'
import { StatusBadge } from '../../components/feedback/StatusBadge'
import { EmptyState } from '../../components/feedback/EmptyState'
import { ConfirmModal } from '../../components/feedback/ConfirmModal'
import { Skeleton } from '../../components/ui/Skeleton'
import {
  Users,
  CheckCircle2,
  XCircle,
  KeyRound,
  ArrowLeft,
  RefreshCw,
  AlertCircle,
  Phone,
  Accessibility,
  HeartPulse,
  Play,
  CheckCircle,
  Clock,
  MapPin,
  Hospital,
  Bed,
  Car,
} from 'lucide-react'
import {
  buscarViagemPorId,
  listarPassageirosViagem,
  validarEmbarque,
  marcarFalta,
  iniciarViagem,
  finalizarViagem,
} from '../../api/viagens'
import { formatPhone, formatDate } from '../../utils/formatters'
import { getErrorMessage } from '../../utils/errors'
import type { Viagem, Atendimento } from '../../types/viagem'
import { toast } from 'sonner'

export const MotoristaViagemDetailsPage: React.FC = () => {
  const { id } = useParams<{ id: string }>()
  const navigate = useNavigate()
  const viagemId = parseInt(id || '0', 10)

  const [viagem, setViagem] = useState<Viagem | null>(null)
  const [passageiros, setPassageiros] = useState<Atendimento[]>([])
  const [isLoading, setIsLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)

  // Trip Lifecycle state
  const [isTripActionLoading, setIsTripActionLoading] = useState(false)
  const [isStartTripModalOpen, setIsStartTripModalOpen] = useState(false)
  const [isEndTripModalOpen, setIsEndTripModalOpen] = useState(false)

  // Validation modal state
  const [atendimentoToValidate, setAtendimentoToValidate] = useState<Atendimento | null>(null)
  const [codigoInput, setCodigoInput] = useState('')
  const [isValidating, setIsValidating] = useState(false)
  const [validationError, setValidationError] = useState<string | null>(null)

  // Absence modal state
  const [atendimentoToMarkAbsent, setAtendimentoToMarkAbsent] = useState<Atendimento | null>(null)
  const [isMarkingAbsent, setIsMarkingAbsent] = useState(false)

  const loadData = async () => {
    if (!viagemId) return
    setIsLoading(true)
    setError(null)
    try {
      const [vData, pData] = await Promise.all([
        buscarViagemPorId(viagemId).catch(() => null),
        listarPassageirosViagem(viagemId).catch(() => []),
      ])
      setViagem(vData)
      setPassageiros(pData || [])
    } catch (err) {
      setError(getErrorMessage(err, 'Erro ao carregar dados da viagem.'))
    } finally {
      setIsLoading(false)
    }
  }

  useEffect(() => {
    loadData()
  }, [viagemId])

  // Lifecycle: Iniciar Viagem
  const handleStartTrip = async () => {
    setIsTripActionLoading(true)
    try {
      const updated = await iniciarViagem(viagemId)
      setViagem(updated)
      toast.success('Viagem iniciada com sucesso! Você já pode validar os códigos de embarque.')
      setIsStartTripModalOpen(false)
    } catch (err: any) {
      if (err?.response?.status === 409) {
        toast.error('Esta viagem já foi iniciada ou não está em estado para início.')
      } else if (err?.response?.status === 403) {
        toast.error('Você não tem permissão para iniciar esta rota.')
      } else {
        toast.error(getErrorMessage(err, 'Não foi possível iniciar a viagem.'))
      }
    } finally {
      setIsTripActionLoading(false)
    }
  }

  // Lifecycle: Finalizar Viagem
  const handleEndTrip = async () => {
    setIsTripActionLoading(true)
    try {
      const updated = await finalizarViagem(viagemId)
      setViagem(updated)
      toast.success('Viagem concluída com sucesso! Repasses computados.')
      setIsEndTripModalOpen(false)
    } catch (err: any) {
      if (err?.response?.status === 409) {
        toast.error('Não é possível finalizar a rota antes de validar o embarque ou marcar falta para todos os passageiros alocados.')
      } else if (err?.response?.status === 403) {
        toast.error('Acesso negado para finalizar esta viagem.')
      } else {
        toast.error(getErrorMessage(err, 'Não foi possível finalizar a viagem.'))
      }
    } finally {
      setIsTripActionLoading(false)
    }
  }

  // Action: Validar Embarque pelo código fornecido pelo passageiro
  const handleValidateBoarding = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!atendimentoToValidate) return
    setValidationError(null)

    const codigo = codigoInput.trim().toUpperCase()
    if (!codigo) {
      setValidationError('Digite o código verbal de 6 dígitos informado pelo passageiro.')
      return
    }

    setIsValidating(true)
    try {
      const updated = await validarEmbarque(viagemId, atendimentoToValidate.id, codigo)
      setPassageiros((prev) =>
        prev.map((a) => (a.id === updated.id ? { ...a, status: 'EMBARCADO' } : a))
      )
      toast.success(`Embarque de ${atendimentoToValidate.pacienteNome} validado com sucesso!`)
      setAtendimentoToValidate(null)
      setCodigoInput('')
    } catch (err: any) {
      if (err?.response?.status === 400 || err?.response?.status === 422) {
        setValidationError('Código de embarque incorreto. Peça ao passageiro para conferir a mensagem do WhatsApp.')
      } else if (err?.response?.status === 409) {
        setValidationError('A viagem precisa estar EM ANDAMENTO para validar o embarque.')
      } else if (err?.response?.status === 403) {
        setValidationError('Você não possui permissão para validar embarques nesta rota.')
      } else {
        setValidationError(
          getErrorMessage(
            err,
            'Código de embarque inválido. Verifique o código e tente novamente.'
          )
        )
      }
    } finally {
      setIsValidating(false)
    }
  }

  // Action: Marcar Falta (apenas se viagem estiver EM_ANDAMENTO)
  const handleMarkAbsent = async () => {
    if (!atendimentoToMarkAbsent) return

    if (viagem?.status !== 'EM_ANDAMENTO') {
      toast.error('A falta de passageiro só pode ser registrada com a viagem EM ANDAMENTO.')
      setAtendimentoToMarkAbsent(null)
      return
    }

    setIsMarkingAbsent(true)
    try {
      const updated = await marcarFalta(viagemId, atendimentoToMarkAbsent.id)
      setPassageiros((prev) =>
        prev.map((a) => (a.id === updated.id ? { ...a, status: 'FALTOU' } : a))
      )
      toast.success(`Falta registrada para ${atendimentoToMarkAbsent.pacienteNome}.`)
      setAtendimentoToMarkAbsent(null)
    } catch (err: any) {
      if (err?.response?.status === 409) {
        toast.error('A falta só pode ser registrada enquanto a viagem estiver EM ANDAMENTO.')
      } else if (err?.response?.status === 403) {
        toast.error('Acesso negado para registrar falta nesta rota.')
      } else {
        toast.error(getErrorMessage(err, 'Erro ao registrar falta do passageiro.'))
      }
    } finally {
      setIsMarkingAbsent(false)
    }
  }

  const isTripInProgress = viagem?.status === 'EM_ANDAMENTO'
  const isTripPlanned = viagem?.status === 'PROGRAMADA'
  const isTripFinished = viagem?.status === 'CONCLUIDA'

  const embarcadosCount = passageiros.filter((p) => p.status === 'EMBARCADO').length
  const faltasCount = passageiros.filter((p) => p.status === 'FALTOU').length

  return (
    <div className="space-y-6">
      {/* Header */}
      <PageHeader
        title={`Rota ${viagem?.codigoViagem || `Viagem #${viagemId}`}`}
        subtitle="Validação de embarque por código verbal, controle de presença e encerramento de rota."
        badge={viagem?.status ? <StatusBadge status={viagem.status} /> : undefined}
        actions={
          <div className="flex items-center gap-2">
            <Link to="/motorista/dashboard">
              <Button variant="outline" size="sm" leftIcon={<ArrowLeft className="w-4 h-4" />}>
                Voltar
              </Button>
            </Link>
            <Button
              variant="outline"
              size="sm"
              onClick={loadData}
              isLoading={isLoading}
              leftIcon={<RefreshCw className="w-3.5 h-3.5" />}
            >
              Atualizar
            </Button>
            {isTripPlanned && (
              <Button
                variant="success"
                size="sm"
                onClick={() => setIsStartTripModalOpen(true)}
                leftIcon={<Play className="w-4 h-4" />}
              >
                Iniciar Viagem
              </Button>
            )}
            {isTripInProgress && (
              <Button
                variant="destructive"
                size="sm"
                onClick={() => setIsEndTripModalOpen(true)}
                leftIcon={<CheckCircle className="w-4 h-4" />}
              >
                Finalizar Viagem
              </Button>
            )}
          </div>
        }
      />

      {error && (
        <div className="p-3.5 rounded-lg bg-red-50 border border-red-200 text-red-800 text-xs flex items-center gap-2">
          <AlertCircle className="w-4 h-4 text-red-600 shrink-0" />
          <span>{error}</span>
        </div>
      )}

      {/* Trip overview card */}
      {viagem && (
        <Card className="p-5 space-y-4 border border-gray-200 bg-white">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-gray-100 pb-3">
            <div className="flex items-center gap-2">
              <span className="font-mono text-xs font-bold px-2 py-0.5 rounded bg-gray-100 text-gray-800 border border-gray-200">
                {viagem.codigoViagem || `VG-${viagem.id}`}
              </span>
              <span className="text-xs text-gray-500 font-medium">
                Data: {formatDate(viagem.dataViagem)}
              </span>
            </div>
            <div className="flex items-center gap-3 text-xs text-gray-600">
              <span className="font-semibold">
                Passageiros: {embarcadosCount} embarcado{embarcadosCount !== 1 ? 's' : ''} • {faltasCount} falta{faltasCount !== 1 ? 's' : ''}
              </span>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3 text-xs">
            <div className="p-3 rounded-lg bg-gray-50 border border-gray-100">
              <div className="flex items-center gap-1.5 text-blue-600 font-semibold mb-1">
                <Clock className="w-3.5 h-3.5" />
                <span>Horário & Turno</span>
              </div>
              <p className="font-bold text-gray-900 text-sm">
                {viagem.horarioSaida || 'A definir'}{' '}
                <span className="text-xs font-normal text-gray-500">({viagem.turno || 'MATUTINO'})</span>
              </p>
            </div>

            <div className="p-3 rounded-lg bg-gray-50 border border-gray-100">
              <div className="flex items-center gap-1.5 text-sky-600 font-semibold mb-1">
                <MapPin className="w-3.5 h-3.5" />
                <span>Origem</span>
              </div>
              <p className="font-bold text-gray-900 truncate">
                {viagem.localOrigemNome || `Local #${viagem.localOrigemId}`}
              </p>
            </div>

            <div className="p-3 rounded-lg bg-gray-50 border border-gray-100 sm:col-span-2 lg:col-span-1">
              <div className="flex items-center gap-1.5 text-teal-600 font-semibold mb-1">
                <Hospital className="w-3.5 h-3.5" />
                <span>Destino de Saúde</span>
              </div>
              <p className="font-bold text-gray-900 truncate">
                {viagem.pontoTratamentoDestinoNome || `Destino #${viagem.pontoTratamentoDestinoId}`}
              </p>
            </div>
          </div>

          {isTripPlanned && (
            <div className="p-3 rounded-lg bg-blue-50 border border-blue-100 text-blue-800 text-xs flex items-center justify-between gap-3">
              <span>Para validar os passageiros e registrar faltas, inicie a viagem clicando no botão ao lado:</span>
              <Button
                variant="success"
                size="sm"
                onClick={() => setIsStartTripModalOpen(true)}
                leftIcon={<Play className="w-3.5 h-3.5" />}
                className="shrink-0"
              >
                Iniciar Viagem Agora
              </Button>
            </div>
          )}
        </Card>
      )}

      {/* Passengers Section */}
      <div className="space-y-3">
        <div className="flex items-center justify-between">
          <h3 className="text-sm font-bold text-gray-900">
            Lista de Passageiros ({passageiros.length})
          </h3>
          <span className="text-xs text-gray-500">
            O passageiro deve fornecer verbalmente o código recebido via WhatsApp/SMS
          </span>
        </div>

        {isLoading ? (
          <Card className="space-y-3 p-6">
            <Skeleton className="h-12 w-full" />
            <Skeleton className="h-16 w-full" />
            <Skeleton className="h-16 w-full" />
          </Card>
        ) : passageiros.length === 0 ? (
          <EmptyState
            icon={<Users className="w-7 h-7" />}
            title="Nenhum passageiro alocado nesta viagem"
            description="A central de regulação ainda não alocou pacientes para esta rota."
          />
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {passageiros.map((p) => (
              <Card
                key={p.id}
                className={`p-5 space-y-3.5 border transition-all ${
                  p.status === 'EMBARCADO'
                    ? 'border-emerald-200 bg-emerald-50/20'
                    : p.status === 'FALTOU'
                    ? 'border-red-200 bg-red-50/20 opacity-75'
                    : 'border-gray-200 hover:border-blue-300'
                }`}
              >
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <h4 className="text-sm font-bold text-gray-900">
                      {p.pacienteNome || `Paciente #${p.pacienteId}`}
                    </h4>
                    <p className="text-xs text-gray-500 mt-0.5">
                      {p.pacienteBairro ? `Bairro: ${p.pacienteBairro}` : 'Localidade não informada'}
                    </p>
                  </div>
                  <StatusBadge status={p.status} />
                </div>

                {/* Special needs flags */}
                <div className="flex items-center gap-1.5 flex-wrap text-[11px]">
                  {p.precisaAcompanhante && (
                    <span className="px-2 py-0.5 rounded-full font-semibold bg-purple-50 text-purple-700 border border-purple-200 flex items-center gap-1">
                      <Users className="w-3 h-3" /> Acompanhante
                    </span>
                  )}
                  {p.precisaCadeiraRodas && (
                    <span className="px-2 py-0.5 rounded-full font-semibold bg-blue-50 text-blue-700 border border-blue-200 flex items-center gap-1">
                      <Accessibility className="w-3 h-3" /> Cadeira de Rodas
                    </span>
                  )}
                  {p.precisaMaca && (
                    <span className="px-2 py-0.5 rounded-full font-semibold bg-amber-50 text-amber-700 border border-amber-200 flex items-center gap-1">
                      <Bed className="w-3 h-3" /> Transporte em Maca
                    </span>
                  )}
                </div>

                {/* Actions: Validate or Mark Absent */}
                <div className="pt-3 border-t border-gray-100 flex items-center justify-between gap-2">
                  {p.status === 'ALOCADO' ? (
                    <>
                      <Button
                        variant="primary"
                        size="sm"
                        onClick={() => {
                          setValidationError(null)
                          setCodigoInput('')
                          setAtendimentoToValidate(p)
                        }}
                        leftIcon={<KeyRound className="w-3.5 h-3.5" />}
                        className="bg-emerald-600 hover:bg-emerald-700 text-xs"
                      >
                        Validar Embarque
                      </Button>

                      <Button
                        variant="ghost"
                        size="sm"
                        disabled={!isTripInProgress}
                        onClick={() => setAtendimentoToMarkAbsent(p)}
                        title={
                          !isTripInProgress
                            ? 'A falta só pode ser registrada com a viagem EM ANDAMENTO'
                            : 'Registrar falta do passageiro'
                        }
                        className="text-red-600 hover:text-red-700 hover:bg-red-50 text-xs disabled:opacity-40 disabled:cursor-not-allowed"
                      >
                        Marcar Falta
                      </Button>
                    </>
                  ) : p.status === 'EMBARCADO' ? (
                    <div className="flex items-center gap-1.5 text-xs font-bold text-emerald-700">
                      <CheckCircle2 className="w-4 h-4" />
                      <span>Embarque validado pelo código</span>
                    </div>
                  ) : (
                    <div className="flex items-center gap-1.5 text-xs font-bold text-red-600">
                      <XCircle className="w-4 h-4" />
                      <span>Passageiro faltou ao ponto</span>
                    </div>
                  )}
                </div>
              </Card>
            ))}
          </div>
        )}
      </div>

      {/* Modal: Iniciar Viagem */}
      <ConfirmModal
        isOpen={isStartTripModalOpen}
        onClose={() => setIsStartTripModalOpen(false)}
        onConfirm={handleStartTrip}
        title="Iniciar Viagem de Saúde"
        description={`Deseja iniciar a rota ${viagem?.codigoViagem || `#${viagemId}`}? O status mudará para EM ANDAMENTO e os pacientes receberão o aviso de início.`}
        confirmText="Iniciar Viagem"
        variant="success"
        isLoading={isTripActionLoading}
      />

      {/* Modal: Finalizar Viagem */}
      <ConfirmModal
        isOpen={isEndTripModalOpen}
        onClose={() => setIsEndTripModalOpen(false)}
        onConfirm={handleEndTrip}
        title="Finalizar Viagem"
        description={`Deseja concluir a viagem ${viagem?.codigoViagem || `#${viagemId}`}? Os repasses dos passageiros validados por código serão computados.`}
        confirmText="Finalizar Rota"
        variant="primary"
        isLoading={isTripActionLoading}
      />

      {/* Modal: Enter verbal boarding code */}
      <Modal
        isOpen={!!atendimentoToValidate}
        onClose={() => setAtendimentoToValidate(null)}
        title="Validar Código de Embarque"
        description={`Peça para o paciente ${atendimentoToValidate?.pacienteNome} informar o código verbal de 6 dígitos.`}
        size="sm"
        footer={
          <>
            <Button
              variant="outline"
              size="sm"
              onClick={() => setAtendimentoToValidate(null)}
              disabled={isValidating}
            >
              Cancelar
            </Button>
            <Button
              variant="primary"
              size="sm"
              type="submit"
              form="validate-code-form"
              isLoading={isValidating}
              className="bg-emerald-600 hover:bg-emerald-700"
            >
              Confirmar Embarque
            </Button>
          </>
        }
      >
        <form id="validate-code-form" onSubmit={handleValidateBoarding} className="space-y-4 text-left">
          {validationError && (
            <div className="p-3 rounded-lg bg-red-50 border border-red-200 text-red-700 text-xs flex items-start gap-2">
              <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
              <span>{validationError}</span>
            </div>
          )}

          <div>
            <Input
              label="Código Verbal (6 Dígitos)"
              placeholder="Ex: SXM7NR"
              required
              autoFocus
              maxLength={10}
              value={codigoInput}
              onChange={(e) => setCodigoInput(e.target.value.toUpperCase())}
              className="font-mono text-center text-lg tracking-widest uppercase font-bold"
            />
            <p className="text-[11px] text-gray-500 mt-1">
              O paciente recebeu este código confidencial no momento da confirmação de agendamento.
            </p>
          </div>
        </form>
      </Modal>

      {/* Confirmation modal for Absence */}
      <ConfirmModal
        isOpen={!!atendimentoToMarkAbsent}
        onClose={() => setAtendimentoToMarkAbsent(null)}
        onConfirm={handleMarkAbsent}
        title="Marcar Falta de Passageiro"
        description={`Deseja registrar que o passageiro ${atendimentoToMarkAbsent?.pacienteNome} não compareceu ao local de embarque? Esta ação não pode ser desfeita.`}
        confirmText="Confirmar Falta"
        variant="destructive"
        isLoading={isMarkingAbsent}
      />
    </div>
  )
}
