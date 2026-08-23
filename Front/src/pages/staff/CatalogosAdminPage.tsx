import React, { useState, useEffect } from 'react'
import { PageHeader } from '../../components/layout/PageHeader'
import { Card, CardHeader, CardTitle, CardDescription } from '../../components/ui/Card'
import { Input } from '../../components/ui/Input'
import { Select } from '../../components/ui/Select'
import { Button } from '../../components/ui/Button'
import { Tabs } from '../../components/ui/Tabs'
import { Modal } from '../../components/ui/Modal'
import { Skeleton } from '../../components/ui/Skeleton'
import { EmptyState } from '../../components/feedback/EmptyState'
import {
  MapPin,
  Hospital,
  Clock,
  Car,
  Plus,
  RefreshCw,
  AlertCircle,
  CheckCircle2,
  Calendar,
} from 'lucide-react'
import {
  listarLocais,
  criarLocal,
  listarPontosTratamento,
  criarPontoTratamento,
  listarHorarios,
  criarHorario,
  listarVeiculos,
} from '../../api/catalogos'
import { getErrorMessage } from '../../utils/errors'
import type {
  Local,
  PontoTratamento,
  Horario,
  Veiculo,
  TipoUnidadeSaude,
  Turno,
} from '../../types/catalogo'
import { toast } from 'sonner'

export const CatalogosAdminPage: React.FC = () => {
  const [activeTab, setActiveTab] = useState<'locais' | 'tratamento' | 'horarios' | 'veiculos'>('locais')

  // Lists state
  const [locais, setLocais] = useState<Local[]>([])
  const [pontos, setPontos] = useState<PontoTratamento[]>([])
  const [horarios, setHorarios] = useState<Horario[]>([])
  const [veiculos, setVeiculos] = useState<Veiculo[]>([])
  const [isLoading, setIsLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)

  // Creation modal states
  const [isModalOpen, setIsModalOpen] = useState(false)
  const [isSubmitting, setIsSubmitting] = useState(false)
  const [modalError, setModalError] = useState<string | null>(null)

  // Forms data
  const [localForm, setLocalForm] = useState({ nome: '', endereco: '', bairro: '', cidade: '', pontoReferencia: '' })
  const [pontoForm, setPontoForm] = useState({ nome: '', tipoUnidade: 'HEMODIALISE' as TipoUnidadeSaude, endereco: '', cidade: '', telefone: '' })
  const [horarioForm, setHorarioForm] = useState({ descricao: '', horarioSaida: '06:00', turno: 'MATUTINO' as Turno })

  const loadAllData = async () => {
    setIsLoading(true)
    setError(null)
    try {
      const [locaisData, pontosData, horariosData, veiculosData] = await Promise.all([
        listarLocais().catch(() => []),
        listarPontosTratamento().catch(() => []),
        listarHorarios().catch(() => []),
        listarVeiculos().catch(() => []),
      ])
      setLocais(locaisData || [])
      setPontos(pontosData || [])
      setHorarios(horariosData || [])
      setVeiculos(veiculosData || [])
    } catch (err) {
      setError(getErrorMessage(err, 'Não foi possível carregar os catálogos.'))
    } finally {
      setIsLoading(false)
    }
  }

  useEffect(() => {
    loadAllData()
  }, [])

  const handleCreate = async (e: React.FormEvent) => {
    e.preventDefault()
    setModalError(null)
    setIsSubmitting(true)

    try {
      if (activeTab === 'locais') {
        const item = await criarLocal({
          nome: localForm.nome.trim(),
          endereco: localForm.endereco.trim() || undefined,
          bairro: localForm.bairro.trim() || undefined,
          cidade: localForm.cidade.trim() || undefined,
          pontoReferencia: localForm.pontoReferencia.trim() || undefined,
        })
        setLocais((prev) => [...prev, item])
        toast.success('Ponto de embarque cadastrado com sucesso.')
        setLocalForm({ nome: '', endereco: '', bairro: '', cidade: '', pontoReferencia: '' })
      } else if (activeTab === 'tratamento') {
        const item = await criarPontoTratamento({
          nome: pontoForm.nome.trim(),
          tipoUnidade: pontoForm.tipoUnidade,
          endereco: pontoForm.endereco.trim() || undefined,
          cidade: pontoForm.cidade.trim() || undefined,
          telefone: pontoForm.telefone.trim() || undefined,
        })
        setPontos((prev) => [...prev, item])
        toast.success('Destino de saúde cadastrado com sucesso.')
        setPontoForm({ nome: '', tipoUnidade: 'HEMODIALISE', endereco: '', cidade: '', telefone: '' })
      } else if (activeTab === 'horarios') {
        const item = await criarHorario({
          descricao: horarioForm.descricao.trim() || undefined,
          horarioSaida: horarioForm.horarioSaida,
          turno: horarioForm.turno,
        })
        setHorarios((prev) => [...prev, item])
        toast.success('Horário cadastrado com sucesso.')
        setHorarioForm({ descricao: '', horarioSaida: '06:00', turno: 'MATUTINO' })
      }
      setIsModalOpen(false)
    } catch (err) {
      setModalError(getErrorMessage(err, 'Erro ao salvar registro no catálogo.'))
    } finally {
      setIsSubmitting(false)
    }
  }

  const tabs = [
    { id: 'locais', label: 'Pontos de Embarque (Locais)', icon: <MapPin className="w-4 h-4" />, badge: locais.length },
    { id: 'tratamento', label: 'Destinos de Saúde', icon: <Hospital className="w-4 h-4" />, badge: pontos.length },
    { id: 'horarios', label: 'Horários & Turnos', icon: <Clock className="w-4 h-4" />, badge: horarios.length },
    { id: 'veiculos', label: 'Veículos Cadastrados', icon: <Car className="w-4 h-4" />, badge: veiculos.length },
  ]

  return (
    <div className="space-y-6">
      <PageHeader
        title="Catálogos Globais da Plataforma"
        subtitle="Origens de embarque, hospitais/clínicas de destino, turnos e frota."
        actions={
          <div className="flex items-center gap-2">
            <Button
              variant="outline"
              size="sm"
              onClick={loadAllData}
              isLoading={isLoading}
              leftIcon={<RefreshCw className="w-3.5 h-3.5" />}
            >
              Atualizar
            </Button>
            {activeTab !== 'veiculos' && (
              <Button
                variant="primary"
                size="sm"
                onClick={() => {
                  setModalError(null)
                  setIsModalOpen(true)
                }}
                leftIcon={<Plus className="w-4 h-4" />}
                className="bg-sky-600 hover:bg-sky-700"
              >
                Novo Item
              </Button>
            )}
          </div>
        }
      />

      {error && (
        <div className="p-4 rounded-xl bg-rose-50 border border-rose-200 text-rose-800 text-xs flex items-center gap-3">
          <AlertCircle className="w-5 h-5 text-rose-600 shrink-0" />
          <span>{error}</span>
        </div>
      )}

      {/* Tabs */}
      <Tabs tabs={tabs} activeTab={activeTab} onChange={(id) => setActiveTab(id as any)} />

      {/* Tab Contents */}
      {isLoading ? (
        <Card className="space-y-4 p-6">
          <Skeleton className="h-10 w-full" />
          <Skeleton className="h-14 w-full" />
          <Skeleton className="h-14 w-full" />
        </Card>
      ) : activeTab === 'locais' ? (
        locais.length === 0 ? (
          <EmptyState
            icon={<MapPin className="w-7 h-7" />}
            title="Nenhum ponto de embarque cadastrado"
            description="Cadastre praças, rodoviárias ou postos de saúde usados como ponto de partida das viagens."
            action={
              <Button variant="primary" size="sm" onClick={() => setIsModalOpen(true)} leftIcon={<Plus className="w-4 h-4" />}>
                Cadastrar Ponto de Embarque
              </Button>
            }
          />
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
            {locais.map((local) => (
              <Card key={local.id} className="p-4 space-y-2">
                <div className="flex items-start justify-between">
                  <div className="flex items-center gap-2 font-bold text-slate-900 text-sm">
                    <MapPin className="w-4 h-4 text-sky-600 shrink-0" />
                    <span>{local.nome}</span>
                  </div>
                  <span className="text-[10px] font-bold px-1.5 py-0.5 rounded bg-slate-100 text-slate-600">
                    ID #{local.id}
                  </span>
                </div>
                <p className="text-xs text-slate-500">{local.endereco || 'Endereço não informado'}</p>
                <div className="flex items-center justify-between text-[11px] text-slate-400 pt-2 border-t border-slate-100">
                  <span>Bairro: {local.bairro || '-'}</span>
                  <span>{local.cidade || '-'}</span>
                </div>
              </Card>
            ))}
          </div>
        )
      ) : activeTab === 'tratamento' ? (
        pontos.length === 0 ? (
          <EmptyState
            icon={<Hospital className="w-7 h-7" />}
            title="Nenhum destino de saúde cadastrado"
            description="Cadastre centros de hemodiálise, hospitais de oncologia e clínicas especializadas."
            action={
              <Button variant="primary" size="sm" onClick={() => setIsModalOpen(true)} leftIcon={<Plus className="w-4 h-4" />}>
                Cadastrar Destino de Saúde
              </Button>
            }
          />
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
            {pontos.map((p) => (
              <Card key={p.id} className="p-4 space-y-2">
                <div className="flex items-start justify-between">
                  <div className="flex items-center gap-2 font-bold text-slate-900 text-sm">
                    <Hospital className="w-4 h-4 text-teal-600 shrink-0" />
                    <span>{p.nome}</span>
                  </div>
                  <span className="text-[10px] font-bold px-1.5 py-0.5 rounded bg-teal-50 text-teal-700 border border-teal-200">
                    {p.tipoUnidade}
                  </span>
                </div>
                <p className="text-xs text-slate-500">{p.endereco || 'Endereço não informado'}</p>
                <div className="flex items-center justify-between text-[11px] text-slate-400 pt-2 border-t border-slate-100">
                  <span>{p.cidade || '-'}</span>
                  <span>{p.telefone || '-'}</span>
                </div>
              </Card>
            ))}
          </div>
        )
      ) : activeTab === 'horarios' ? (
        horarios.length === 0 ? (
          <EmptyState
            icon={<Clock className="w-7 h-7" />}
            title="Nenhum horário cadastrado"
            description="Cadastre as janelas de saída de viagens (matutino, vespertino, noturno)."
            action={
              <Button variant="primary" size="sm" onClick={() => setIsModalOpen(true)} leftIcon={<Plus className="w-4 h-4" />}>
                Cadastrar Horário
              </Button>
            }
          />
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
            {horarios.map((h) => (
              <Card key={h.id} className="p-4 space-y-2">
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-2 font-bold text-slate-900 text-sm">
                    <Clock className="w-4 h-4 text-purple-600 shrink-0" />
                    <span className="text-lg font-black">{h.horarioSaida}</span>
                  </div>
                  <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-purple-50 text-purple-700 border border-purple-200">
                    {h.turno}
                  </span>
                </div>
                <p className="text-xs text-slate-500">{h.descricao || 'Saída regular programada'}</p>
              </Card>
            ))}
          </div>
        )
      ) : (
        veiculos.length === 0 ? (
          <EmptyState
            icon={<Car className="w-7 h-7" />}
            title="Nenhum veículo cadastrado"
            description="Veículos são vinculados pelos motoristas através do aplicativo do condutor."
          />
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
            {veiculos.map((v) => (
              <Card key={v.id} className="p-4 space-y-2">
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-2 font-bold text-slate-900 text-sm">
                    <Car className="w-4 h-4 text-sky-600 shrink-0" />
                    <span>{v.modelo}</span>
                  </div>
                  <span className="font-mono text-xs font-bold px-2 py-0.5 rounded bg-slate-100 text-slate-800 border border-slate-200">
                    {v.placa}
                  </span>
                </div>
                <div className="flex items-center justify-between text-xs text-slate-600 pt-2 border-t border-slate-100">
                  <span>Capacidade: <strong>{v.capacidadePassageiros} passageiros</strong></span>
                  <span className="text-[11px] text-slate-400">{v.tipoVeiculo}</span>
                </div>
              </Card>
            ))}
          </div>
        )
      )}

      {/* Creation Modal */}
      <Modal
        isOpen={isModalOpen}
        onClose={() => setIsModalOpen(false)}
        title={
          activeTab === 'locais'
            ? 'Novo Ponto de Embarque'
            : activeTab === 'tratamento'
            ? 'Novo Destino de Saúde'
            : 'Novo Horário / Turno'
        }
        description="Preencha os campos para adicionar um novo registro ao catálogo global."
        size="md"
        footer={
          <>
            <Button variant="outline" size="sm" onClick={() => setIsModalOpen(false)} disabled={isSubmitting}>
              Cancelar
            </Button>
            <Button
              variant="primary"
              size="sm"
              type="submit"
              form="create-catalog-form"
              isLoading={isSubmitting}
            >
              Salvar no Catálogo
            </Button>
          </>
        }
      >
        <form id="create-catalog-form" onSubmit={handleCreate} className="space-y-4 text-left">
          {modalError && (
            <div className="p-3 rounded-xl bg-rose-50 border border-rose-200 text-rose-700 text-xs flex items-center gap-2">
              <AlertCircle className="w-4 h-4 shrink-0" />
              <span>{modalError}</span>
            </div>
          )}

          {activeTab === 'locais' && (
            <>
              <Input
                label="Nome do Ponto de Embarque"
                placeholder="Ex: Terminal Rodoviário Central"
                required
                value={localForm.nome}
                onChange={(e) => setLocalForm({ ...localForm, nome: e.target.value })}
              />
              <Input
                label="Endereço / Logradouro"
                placeholder="Praça da Matriz, S/N"
                value={localForm.endereco}
                onChange={(e) => setLocalForm({ ...localForm, endereco: e.target.value })}
              />
              <div className="grid grid-cols-2 gap-3">
                <Input
                  label="Bairro"
                  placeholder="Centro"
                  value={localForm.bairro}
                  onChange={(e) => setLocalForm({ ...localForm, bairro: e.target.value })}
                />
                <Input
                  label="Cidade"
                  placeholder="Feira de Santana"
                  value={localForm.cidade}
                  onChange={(e) => setLocalForm({ ...localForm, cidade: e.target.value })}
                />
              </div>
              <Input
                label="Ponto de Referência"
                placeholder="Em frente ao posto de saúde central"
                value={localForm.pontoReferencia}
                onChange={(e) => setLocalForm({ ...localForm, pontoReferencia: e.target.value })}
              />
            </>
          )}

          {activeTab === 'tratamento' && (
            <>
              <Input
                label="Nome da Unidade de Saúde"
                placeholder="Ex: Clínica Santo Antônio Hemodiálise"
                required
                value={pontoForm.nome}
                onChange={(e) => setPontoForm({ ...pontoForm, nome: e.target.value })}
              />
              <Select
                label="Especialidade / Tipo da Unidade"
                required
                value={pontoForm.tipoUnidade}
                onChange={(e) => setPontoForm({ ...pontoForm, tipoUnidade: e.target.value as TipoUnidadeSaude })}
              >
                <option value="HEMODIALISE">Hemodiálise / Nefrologia</option>
                <option value="ONCOLOGIA">Oncologia / Quimioterapia</option>
                <option value="HOSPITAL_GERAL">Hospital Geral</option>
                <option value="POLICLINICA_REGIONAL">Policlínica Regional</option>
                <option value="REABILITACAO">Centro de Reabilitação</option>
                <option value="OUTRO">Outro Centro Médico</option>
              </Select>
              <Input
                label="Endereço"
                placeholder="Av. Presidente Dutra, 500"
                value={pontoForm.endereco}
                onChange={(e) => setPontoForm({ ...pontoForm, endereco: e.target.value })}
              />
              <div className="grid grid-cols-2 gap-3">
                <Input
                  label="Cidade"
                  placeholder="Feira de Santana"
                  value={pontoForm.cidade}
                  onChange={(e) => setPontoForm({ ...pontoForm, cidade: e.target.value })}
                />
                <Input
                  label="Telefone da Unidade"
                  placeholder="(75) 3221-0000"
                  value={pontoForm.telefone}
                  onChange={(e) => setPontoForm({ ...pontoForm, telefone: e.target.value })}
                />
              </div>
            </>
          )}

          {activeTab === 'horarios' && (
            <>
              <Input
                type="time"
                label="Horário Previsto de Saída"
                required
                value={horarioForm.horarioSaida}
                onChange={(e) => setHorarioForm({ ...horarioForm, horarioSaida: e.target.value })}
              />
              <Select
                label="Turno"
                required
                value={horarioForm.turno}
                onChange={(e) => setHorarioForm({ ...horarioForm, turno: e.target.value as Turno })}
              >
                <option value="MATUTINO">Matutino (Manhã)</option>
                <option value="VESPERTINO">Vespertino (Tarde)</option>
                <option value="NOTURNO">Noturno (Noite)</option>
              </Select>
              <Input
                label="Descrição / Observação"
                placeholder="Ex: Turno da manhã Hemodiálise"
                value={horarioForm.descricao}
                onChange={(e) => setHorarioForm({ ...horarioForm, descricao: e.target.value })}
              />
            </>
          )}
        </form>
      </Modal>
    </div>
  )
}

