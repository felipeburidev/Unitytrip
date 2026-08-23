import React, { useState, useEffect } from 'react'
import { Link } from 'react-router-dom'
import { Card, CardHeader, CardTitle, CardDescription } from '../../components/ui/Card'
import { Input } from '../../components/ui/Input'
import { Select } from '../../components/ui/Select'
import { Textarea } from '../../components/ui/Textarea'
import { Checkbox } from '../../components/ui/Checkbox'
import { Button } from '../../components/ui/Button'
import { UserCheck, CheckCircle2, AlertCircle, ArrowLeft, Send } from 'lucide-react'
import { cadastrarPaciente } from '../../api/pacientes'
import { listarEmpresasPublicas } from '../../api/empresas'
import { formatCPF, formatPhone, unmask } from '../../utils/formatters'
import { getErrorMessage } from '../../utils/errors'
import type { EmpresaPublica } from '../../types/empresa'

export const CadastroPacientePage: React.FC = () => {
  const [empresas, setEmpresas] = useState<EmpresaPublica[]>([])
  const [isLoadingEmpresas, setIsLoadingEmpresas] = useState(true)

  const [formData, setFormData] = useState({
    empresaId: '',
    nomeCompleto: '',
    telefoneWhatsapp: '',
    cpf: '',
    cartaoSus: '',
    dataNascimento: '',
    endereco: '',
    bairro: '',
    precisaAcompanhante: false,
    precisaCadeiraRodas: false,
    precisaMaca: false,
    observacoesMedicas: '',
  })

  const [isLoading, setIsLoading] = useState(false)
  const [errorMsg, setErrorMsg] = useState<string | null>(null)
  const [success, setSuccess] = useState(false)

  useEffect(() => {
    let isMounted = true
    async function carregarEmpresas() {
      setIsLoadingEmpresas(true)
      try {
        const data = await listarEmpresasPublicas()
        if (isMounted) {
          setEmpresas(data || [])
          if (data && data.length > 0) {
            setFormData((prev) => ({
              ...prev,
              empresaId: prev.empresaId || String(data[0].id),
            }))
          }
        }
      } catch {
        // Silently handle error, user can still see if empty
      } finally {
        if (isMounted) setIsLoadingEmpresas(false)
      }
    }
    carregarEmpresas()
    return () => { isMounted = false }
  }, [])

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    setErrorMsg(null)

    const rawCpf = unmask(formData.cpf)
    if (rawCpf.length !== 11) {
      setErrorMsg('O CPF deve conter exatamente 11 dígitos.')
      return
    }

    const rawTelefone = unmask(formData.telefoneWhatsapp)
    if (rawTelefone.length < 10) {
      setErrorMsg('Informe um número de WhatsApp válido com DDD.')
      return
    }

    const idEmpresa = parseInt(formData.empresaId, 10)
    if (isNaN(idEmpresa) || idEmpresa <= 0) {
      setErrorMsg('Selecione a Prefeitura ou Organização responsável pelo seu transporte.')
      return
    }

    setIsLoading(true)

    try {
      await cadastrarPaciente({
        empresaId: idEmpresa,
        nomeCompleto: formData.nomeCompleto.trim(),
        telefoneWhatsapp: rawTelefone,
        cpf: rawCpf,
        cartaoSus: formData.cartaoSus.trim() || undefined,
        dataNascimento: formData.dataNascimento || undefined,
        endereco: formData.endereco.trim() || undefined,
        bairro: formData.bairro.trim() || undefined,
        precisaAcompanhante: formData.precisaAcompanhante,
        precisaCadeiraRodas: formData.precisaCadeiraRodas,
        precisaMaca: formData.precisaMaca,
        observacoesMedicas: formData.observacoesMedicas.trim() || undefined,
      })
      setSuccess(true)
    } catch (err) {
      setErrorMsg(getErrorMessage(err, 'Erro ao solicitar cadastro de paciente. Verifique os dados.'))
    } finally {
      setIsLoading(false)
    }
  }

  if (success) {
    return (
      <div className="w-full max-w-md mx-auto">
        <Card className="text-center p-8 space-y-6">
          <div className="w-12 h-12 rounded-full bg-emerald-50 text-emerald-600 flex items-center justify-center mx-auto">
            <CheckCircle2 className="w-8 h-8" />
          </div>
          <div className="space-y-2">
            <h2 className="text-xl font-bold text-gray-900">Solicitação Enviada!</h2>
            <p className="text-sm text-gray-600">
              <strong>Cadastro recebido. Aguardando aprovação da Secretaria de Saúde.</strong>
            </p>
            <p className="text-xs text-gray-500 max-w-sm mx-auto">
              A equipe da sua prefeitura analisará sua solicitação e o contato será realizado via WhatsApp quando o transporte for programado.
            </p>
          </div>
          <div className="pt-2 flex items-center justify-center gap-3">
            <Link to="/">
              <Button variant="outline" size="sm">
                Página Inicial
              </Button>
            </Link>
            <Button
              variant="primary"
              size="sm"
              onClick={() => {
                setSuccess(false)
                setFormData({
                  empresaId: empresas.length > 0 ? String(empresas[0].id) : '',
                  nomeCompleto: '',
                  telefoneWhatsapp: '',
                  cpf: '',
                  cartaoSus: '',
                  dataNascimento: '',
                  endereco: '',
                  bairro: '',
                  precisaAcompanhante: false,
                  precisaCadeiraRodas: false,
                  precisaMaca: false,
                  observacoesMedicas: '',
                })
              }}
            >
              Novo Cadastro
            </Button>
          </div>
        </Card>
      </div>
    )
  }

  return (
    <div className="w-full max-w-2xl mx-auto">
      <Card className="p-6 sm:p-8">
        <CardHeader className="pb-4 border-gray-100">
          <div className="flex items-center gap-3 mb-1">
            <div className="w-9 h-9 rounded-lg bg-blue-50 text-blue-600 flex items-center justify-center">
              <UserCheck className="w-5 h-5" />
            </div>
            <div>
              <CardTitle className="text-lg font-bold text-gray-900">
                Solicitação de Transporte em Saúde (TFD)
              </CardTitle>
              <CardDescription className="text-xs text-gray-500">
                Cadastre seus dados para atendimento e agendamento de viagens hospitalares
              </CardDescription>
            </div>
          </div>
        </CardHeader>

        {errorMsg && (
          <div className="mb-5 p-3 rounded-md bg-red-50 border border-red-100 text-red-700 text-xs flex items-start gap-2">
            <AlertCircle className="w-4 h-4 shrink-0 text-red-500 mt-0.5" />
            <span>{errorMsg}</span>
          </div>
        )}

        <form onSubmit={handleSubmit} className="space-y-4 text-left">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div className="sm:col-span-2">
              <Select
                label="Prefeitura ou Organização de Saúde Responsável"
                required
                value={formData.empresaId}
                onChange={(e) => setFormData({ ...formData, empresaId: e.target.value })}
                disabled={isLoadingEmpresas}
                helperText="Selecione o município ou instituição responsável por autorizar sua viagem"
              >
                {isLoadingEmpresas ? (
                  <option value="">Carregando organizações...</option>
                ) : empresas.length === 0 ? (
                  <option value="">Nenhuma organização disponível no momento</option>
                ) : (
                  empresas.map((emp) => (
                    <option key={emp.id} value={emp.id}>
                      {emp.nome} — {emp.cidade}/{emp.estado}
                    </option>
                  ))
                )}
              </Select>
            </div>

            <div className="sm:col-span-2">
              <Input
                label="Nome Completo do Paciente"
                placeholder="Ex: Maria José de Oliveira"
                required
                value={formData.nomeCompleto}
                onChange={(e) => setFormData({ ...formData, nomeCompleto: e.target.value })}
              />
            </div>

            <div>
              <Input
                label="Telefone / WhatsApp"
                placeholder="(75) 98888-1111"
                required
                value={formData.telefoneWhatsapp}
                onChange={(e) =>
                  setFormData({ ...formData, telefoneWhatsapp: formatPhone(e.target.value) })
                }
                helperText="Número para envio do código de embarque"
              />
            </div>

            <div>
              <Input
                label="CPF do Paciente"
                placeholder="000.000.000-00"
                required
                value={formData.cpf}
                onChange={(e) => setFormData({ ...formData, cpf: formatCPF(e.target.value) })}
                helperText="Protegido de acordo com a LGPD"
              />
            </div>

            <div>
              <Input
                label="Cartão SUS"
                placeholder="700000000000000"
                value={formData.cartaoSus}
                onChange={(e) => setFormData({ ...formData, cartaoSus: e.target.value })}
              />
            </div>

            <div>
              <Input
                type="date"
                label="Data de Nascimento"
                value={formData.dataNascimento}
                onChange={(e) => setFormData({ ...formData, dataNascimento: e.target.value })}
              />
            </div>

            <div>
              <Input
                label="Endereço / Logradouro"
                placeholder="Rua, Número, Complemento"
                value={formData.endereco}
                onChange={(e) => setFormData({ ...formData, endereco: e.target.value })}
              />
            </div>

            <div>
              <Input
                label="Bairro / Localidade"
                placeholder="Ex: Centro, Tomba, Mangabeira, etc."
                required
                value={formData.bairro}
                onChange={(e) => setFormData({ ...formData, bairro: e.target.value })}
                helperText="Bairro para rota do transporte"
              />
            </div>

            {/* Special Needs Checkboxes */}
            <div className="sm:col-span-2 p-4 rounded-lg bg-gray-50 border border-gray-100 space-y-3">
              <p className="text-xs font-semibold text-gray-700">
                Necessidades Especiais de Transporte
              </p>
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                <Checkbox
                  label="Precisa de Acompanhante"
                  checked={formData.precisaAcompanhante}
                  onChange={(e) =>
                    setFormData({ ...formData, precisaAcompanhante: e.target.checked })
                  }
                />
                <Checkbox
                  label="Cadeira de Rodas"
                  checked={formData.precisaCadeiraRodas}
                  onChange={(e) =>
                    setFormData({ ...formData, precisaCadeiraRodas: e.target.checked })
                  }
                />
                <Checkbox
                  label="Precisa de Maca"
                  checked={formData.precisaMaca}
                  onChange={(e) => setFormData({ ...formData, precisaMaca: e.target.checked })}
                />
              </div>
            </div>

            <div className="sm:col-span-2">
              <Textarea
                label="Observações Médicas ou de Mobilidade"
                placeholder="Ex: Paciente faz hemodiálise às terças e quintas pela manhã no Hospital Geral..."
                rows={3}
                value={formData.observacoesMedicas}
                onChange={(e) => setFormData({ ...formData, observacoesMedicas: e.target.value })}
              />
            </div>
          </div>

          <div className="pt-4 flex flex-col sm:flex-row items-center justify-between gap-3 border-t border-gray-100">
            <Link to="/" className="w-full sm:w-auto">
              <Button variant="ghost" size="sm" type="button" leftIcon={<ArrowLeft className="w-4 h-4" />}>
                Voltar
              </Button>
            </Link>
            <Button
              type="submit"
              variant="primary"
              size="md"
              isLoading={isLoading}
              className="w-full sm:w-auto"
              rightIcon={<Send className="w-4 h-4" />}
            >
              Enviar Solicitação
            </Button>
          </div>
        </form>
      </Card>
    </div>
  )
}
