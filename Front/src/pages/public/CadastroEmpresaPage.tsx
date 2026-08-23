import React, { useState } from 'react'
import { Link } from 'react-router-dom'
import { Card, CardHeader, CardTitle, CardDescription } from '../../components/ui/Card'
import { Input } from '../../components/ui/Input'
import { Select } from '../../components/ui/Select'
import { Button } from '../../components/ui/Button'
import { Building2, CheckCircle2, AlertCircle, ArrowLeft, Send } from 'lucide-react'
import { cadastrarEmpresa } from '../../api/empresas'
import { formatCNPJ, formatPhone, unmask } from '../../utils/formatters'
import { getErrorMessage } from '../../utils/errors'
import type { TipoEmpresa } from '../../types/empresa'

export const CadastroEmpresaPage: React.FC = () => {
  const [formData, setFormData] = useState({
    nome: '',
    tipo: 'PREFEITURA' as TipoEmpresa,
    cnpj: '',
    cidade: '',
    estado: 'BA',
    emailContato: '',
    telefoneContato: '',
    adminNome: '',
    adminEmail: '',
    adminSenha: '',
  })

  const [isLoading, setIsLoading] = useState(false)
  const [errorMsg, setErrorMsg] = useState<string | null>(null)
  const [success, setSuccess] = useState(false)

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    setErrorMsg(null)

    const rawCnpj = unmask(formData.cnpj)
    if (rawCnpj.length !== 14) {
      setErrorMsg('O CNPJ deve conter 14 dígitos válidos.')
      return
    }

    if (!formData.adminNome.trim() || !formData.adminEmail.trim() || !formData.adminSenha.trim()) {
      setErrorMsg('Preencha os dados do primeiro administrador da empresa.')
      return
    }

    if (formData.adminSenha.length < 8) {
      setErrorMsg('A senha do administrador deve ter no mínimo 8 caracteres.')
      return
    }

    setIsLoading(true)

    try {
      await cadastrarEmpresa({
        nome: formData.nome.trim(),
        tipo: formData.tipo,
        cnpj: rawCnpj,
        cidade: formData.cidade.trim(),
        estado: formData.estado.trim().toUpperCase(),
        emailContato: formData.emailContato.trim() || undefined,
        telefoneContato: unmask(formData.telefoneContato) || undefined,
        valorPadraoRepasseMotorista: 50.0,
        adminNome: formData.adminNome.trim(),
        adminEmail: formData.adminEmail.trim().toLowerCase(),
        adminSenha: formData.adminSenha,
      })
      setSuccess(true)
    } catch (err) {
      setErrorMsg(getErrorMessage(err, 'Erro ao cadastrar organização. Verifique os dados e tente novamente.'))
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
            <h2 className="text-xl font-bold text-gray-900">Cadastro Realizado com Sucesso!</h2>
            <p className="text-sm text-gray-600">
              <strong>Empresa cadastrada com sucesso. Aguardando aprovação da plataforma.</strong>
            </p>
            <p className="text-xs text-gray-500 max-w-sm mx-auto">
              Nossa equipe de auditoria analisará as informações de sua organização e enviará as credenciais do primeiro administrador por e-mail.
            </p>
          </div>
          <div className="pt-2 flex items-center justify-center gap-3">
            <Link to="/">
              <Button variant="outline" size="sm">
                Página Inicial
              </Button>
            </Link>
            <Link to="/login">
              <Button variant="primary" size="sm">
                Ir para o Login
              </Button>
            </Link>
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
              <Building2 className="w-5 h-5" />
            </div>
            <div>
              <CardTitle className="text-lg font-bold text-gray-900">
                Cadastro de Empresa / Prefeitura
              </CardTitle>
              <CardDescription className="text-xs text-gray-500">
                Cadastre sua organização para gerenciar o transporte de saúde de seus cidadãos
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
              <Input
                label="Razão Social / Nome da Entidade"
                placeholder="Ex: Prefeitura Municipal de Feira de Santana"
                required
                value={formData.nome}
                onChange={(e) => setFormData({ ...formData, nome: e.target.value })}
              />
            </div>

            <div>
              <Select
                label="Tipo de Organização"
                required
                value={formData.tipo}
                onChange={(e) => setFormData({ ...formData, tipo: e.target.value as TipoEmpresa })}
              >
                <option value="PREFEITURA">Prefeitura / Secretaria de Saúde</option>
                <option value="CLINICA">Clínica / Centro Especializado</option>
              </Select>
            </div>

            <div>
              <Input
                label="CNPJ"
                placeholder="00.000.000/0000-00"
                required
                value={formData.cnpj}
                onChange={(e) => setFormData({ ...formData, cnpj: formatCNPJ(e.target.value) })}
                helperText="14 dígitos com validação"
              />
            </div>

            <div>
              <Input
                label="Cidade"
                placeholder="Ex: Feira de Santana"
                required
                value={formData.cidade}
                onChange={(e) => setFormData({ ...formData, cidade: e.target.value })}
              />
            </div>

            <div>
              <Input
                label="Estado (UF)"
                placeholder="BA"
                required
                maxLength={2}
                value={formData.estado}
                onChange={(e) => setFormData({ ...formData, estado: e.target.value.toUpperCase() })}
              />
            </div>

            <div>
              <Input
                type="email"
                label="E-mail Institucional"
                placeholder="saude@prefeitura.ba.gov.br"
                value={formData.emailContato}
                onChange={(e) => setFormData({ ...formData, emailContato: e.target.value })}
                helperText="Para recebimento de acessos"
              />
            </div>

            <div>
              <Input
                label="Telefone / WhatsApp de Contato"
                placeholder="(75) 98888-7777"
                value={formData.telefoneContato}
                onChange={(e) => setFormData({ ...formData, telefoneContato: formatPhone(e.target.value) })}
              />
            </div>

            {/* Administrador Responsável */}
            <div className="sm:col-span-2 p-4 rounded-lg bg-gray-50 border border-gray-100 space-y-3">
              <p className="text-xs font-semibold text-gray-700">
                Dados do Primeiro Administrador da Empresa
              </p>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div className="sm:col-span-2">
                  <Input
                    label="Nome do Gestor / Responsável"
                    placeholder="Ex: Maria Gestora da Silva"
                    required
                    value={formData.adminNome}
                    onChange={(e) => setFormData({ ...formData, adminNome: e.target.value })}
                  />
                </div>
                <div>
                  <Input
                    type="email"
                    label="E-mail de Acesso do Administrador"
                    placeholder="gestora@prefeitura.ba.gov.br"
                    required
                    value={formData.adminEmail}
                    onChange={(e) => setFormData({ ...formData, adminEmail: e.target.value })}
                  />
                </div>
                <div>
                  <Input
                    type="password"
                    label="Senha de Acesso"
                    placeholder="Mínimo 8 caracteres"
                    required
                    value={formData.adminSenha}
                    onChange={(e) => setFormData({ ...formData, adminSenha: e.target.value })}
                  />
                </div>
              </div>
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
              Concluir Cadastro
            </Button>
          </div>
        </form>
      </Card>
    </div>
  )
}
