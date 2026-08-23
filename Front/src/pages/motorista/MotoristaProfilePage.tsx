import React, { useState, useEffect } from 'react'
import { PageHeader } from '../../components/layout/PageHeader'
import { Card, CardHeader, CardTitle, CardDescription } from '../../components/ui/Card'
import { Button } from '../../components/ui/Button'
import { Input } from '../../components/ui/Input'
import { Select } from '../../components/ui/Select'
import { Checkbox } from '../../components/ui/Checkbox'
import { Modal } from '../../components/ui/Modal'
import { StatusBadge } from '../../components/feedback/StatusBadge'
import { Skeleton } from '../../components/ui/Skeleton'
import {
  Car,
  User,
  Phone,
  Mail,
  CreditCard,
  Calendar,
  ShieldCheck,
  RefreshCw,
  AlertCircle,
  Plus,
  CheckCircle2,
} from 'lucide-react'
import { obterMeuPerfilMotorista } from '../../api/motoristas'
import { criarVeiculo } from '../../api/catalogos'
import { formatDate, formatPhone } from '../../utils/formatters'
import { getErrorMessage } from '../../utils/errors'
import type { Motorista } from '../../types/motorista'
import type { TipoVeiculo } from '../../types/catalogo'
import { toast } from 'sonner'

export const MotoristaProfilePage: React.FC = () => {
  const [motorista, setMotorista] = useState<Motorista | null>(null)
  const [isLoading, setIsLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)

  // Add Vehicle Modal
  const [isVehicleModalOpen, setIsVehicleModalOpen] = useState(false)
  const [isSubmittingVehicle, setIsSubmittingVehicle] = useState(false)
  const [vehicleForm, setVehicleForm] = useState({
    modelo: '',
    placa: '',
    capacidadePassageiros: 15,
    tipoVeiculo: 'VAN' as TipoVeiculo,
    acessibilidade: true,
  })

  const loadProfile = async () => {
    setIsLoading(true)
    setError(null)
    try {
      const data = await obterMeuPerfilMotorista()
      setMotorista(data)
    } catch (err) {
      setError(getErrorMessage(err, 'Não foi possível carregar os dados do seu perfil de motorista.'))
    } finally {
      setIsLoading(false)
    }
  }

  useEffect(() => {
    loadProfile()
  }, [])

  const handleCreateVehicle = async (e: React.FormEvent) => {
    e.preventDefault()
    setIsSubmittingVehicle(true)
    try {
      await criarVeiculo({
        modelo: vehicleForm.modelo.trim(),
        placa: vehicleForm.placa.trim().toUpperCase(),
        capacidadePassageiros: Number(vehicleForm.capacidadePassageiros),
        tipoVeiculo: vehicleForm.tipoVeiculo,
        acessibilidade: vehicleForm.acessibilidade,
      })
      toast.success('Veículo cadastrado e definido como seu padrão com sucesso!')
      setIsVehicleModalOpen(false)
      loadProfile()
    } catch (err) {
      toast.error(getErrorMessage(err, 'Erro ao cadastrar veículo.'))
    } finally {
      setIsSubmittingVehicle(false)
    }
  }

  return (
    <div className="space-y-6 max-w-4xl">
      <PageHeader
        title="Perfil & Veículo do Motorista"
        subtitle="Seus dados profissionais credenciados e automóvel padrão para viagens."
        badge={motorista?.status ? <StatusBadge status={motorista.status} /> : undefined}
        actions={
          <div className="flex items-center gap-2">
            <Button
              variant="outline"
              size="sm"
              onClick={loadProfile}
              isLoading={isLoading}
              leftIcon={<RefreshCw className="w-3.5 h-3.5" />}
            >
              Atualizar
            </Button>
            <Button
              variant="primary"
              size="sm"
              onClick={() => setIsVehicleModalOpen(true)}
              leftIcon={<Plus className="w-4 h-4" />}
              className="bg-sky-600 hover:bg-sky-700"
            >
              Cadastrar Veículo
            </Button>
          </div>
        }
      />

      {error && (
        <div className="p-4 rounded-xl bg-amber-50 border border-amber-200 text-amber-800 text-xs flex items-center gap-3">
          <AlertCircle className="w-5 h-5 text-amber-600 shrink-0" />
          <span>{error}</span>
        </div>
      )}

      {isLoading ? (
        <Card className="space-y-4 p-6">
          <Skeleton className="h-20 w-full" />
          <Skeleton className="h-40 w-full" />
        </Card>
      ) : motorista ? (
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          {/* Driver Avatar Card */}
          <Card className="text-center p-6 space-y-4">
            <div className="w-16 h-16 rounded-full bg-blue-100 text-blue-700 flex items-center justify-center font-bold text-xl mx-auto">
              {motorista.nome ? motorista.nome.charAt(0).toUpperCase() : 'M'}
            </div>
            <div>
              <h3 className="text-sm font-semibold text-gray-900">{motorista.nome}</h3>
              <p className="text-xs text-gray-500 mt-0.5">{motorista.email}</p>
            </div>
            <div className="pt-2 flex justify-center">
              <StatusBadge status={motorista.status} />
            </div>
          </Card>

          {/* Details Card */}
          <Card className="md:col-span-2 space-y-4">
            <CardHeader className="pb-3 border-slate-100">
              <CardTitle className="text-base font-bold text-slate-800">Dados da Habilitação & Contato</CardTitle>
              <CardDescription className="text-xs text-slate-500">
                Informações auditadas pela equipe de segurança UnityTrip
              </CardDescription>
            </CardHeader>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-xs">
              <div className="p-3.5 rounded-xl border border-slate-100 bg-slate-50/50">
                <span className="text-slate-400 font-semibold block uppercase text-[10px]">
                  Número da CNH
                </span>
                <span className="font-bold text-slate-800 text-sm mt-0.5 block font-mono">
                  {motorista.cnh}
                </span>
              </div>

              <div className="p-3.5 rounded-xl border border-slate-100 bg-slate-50/50">
                <span className="text-slate-400 font-semibold block uppercase text-[10px]">
                  Categoria da CNH
                </span>
                <span className="font-bold text-slate-800 text-sm mt-0.5 block">
                  Categoria {motorista.cnhCategoria}
                </span>
              </div>

              <div className="p-3.5 rounded-xl border border-slate-100 bg-slate-50/50">
                <span className="text-slate-400 font-semibold block uppercase text-[10px]">
                  Validade da CNH
                </span>
                <span className="font-bold text-slate-800 text-sm mt-0.5 block">
                  {formatDate(motorista.cnhValidade)}
                </span>
              </div>

              <div className="p-3.5 rounded-xl border border-slate-100 bg-slate-50/50">
                <span className="text-slate-400 font-semibold block uppercase text-[10px]">
                  Telefone / WhatsApp
                </span>
                <span className="font-bold text-slate-800 text-sm mt-0.5 block">
                  {formatPhone(motorista.telefone)}
                </span>
              </div>

              <div className="sm:col-span-2 p-3.5 rounded-xl border border-slate-100 bg-slate-50/50">
                <span className="text-slate-400 font-semibold block uppercase text-[10px]">
                  Chave PIX Cadastrada
                </span>
                <span className="font-bold text-emerald-700 text-sm mt-0.5 block font-mono">
                  {motorista.chavePix || 'Não informada'}
                </span>
              </div>
            </div>
          </Card>
        </div>
      ) : null}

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
              className="bg-sky-600 hover:bg-sky-700"
            >
              Salvar Veículo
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

