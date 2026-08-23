import React, { useState } from 'react'
import { Link } from 'react-router-dom'
import { Card, CardHeader, CardTitle, CardDescription } from '../../components/ui/Card'
import { Input } from '../../components/ui/Input'
import { Select } from '../../components/ui/Select'
import { Button } from '../../components/ui/Button'
import { Car, CheckCircle2, AlertCircle, ArrowLeft, Send } from 'lucide-react'
import { cadastrarMotorista } from '../../api/motoristas'
import { formatCPF, formatPhone, unmask } from '../../utils/formatters'
import { getErrorMessage } from '../../utils/errors'

export const CadastroMotoristaPage: React.FC = () => {
  const [formData, setFormData] = useState({
    nome: '',
    email: '',
    senha: '',
    confirmarSenha: '',
    cpf: '',
    cnh: '',
    cnhCategoria: 'D',
    cnhValidade: '',
    telefone: '',
    chavePix: '',
  })

  const [isLoading, setIsLoading] = useState(false)
  const [errorMsg, setErrorMsg] = useState<string | null>(null)
  const [success, setSuccess] = useState(false)

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    setErrorMsg(null)

    const rawCpf = unmask(formData.cpf)
    if (rawCpf.length !== 11) {
      setErrorMsg('O CPF informado deve conter 11 dígitos.')
      return
    }

    if (formData.senha.length < 8) {
      setErrorMsg('A senha de acesso deve possuir no mínimo 8 caracteres.')
      return
    }

    if (formData.senha !== formData.confirmarSenha) {
      setErrorMsg('A confirmação de senha não coincide com a senha digitada.')
      return
    }

    if (!formData.cnhValidade) {
      setErrorMsg('Por favor, informe a data de validade da sua CNH.')
      return
    }

    const rawTelefone = unmask(formData.telefone)
    if (rawTelefone.length < 10) {
      setErrorMsg('Por favor, informe um número de telefone/WhatsApp válido.')
      return
    }

    setIsLoading(true)

    try {
      await cadastrarMotorista({
        nome: formData.nome.trim(),
        email: formData.email.trim().toLowerCase(),
        senha: formData.senha,
        cpf: rawCpf,
        cnh: formData.cnh.trim(),
        cnhCategoria: formData.cnhCategoria,
        cnhValidade: formData.cnhValidade,
        telefone: rawTelefone,
        chavePix: formData.chavePix.trim() || undefined,
      })
      setSuccess(true)
    } catch (err) {
      setErrorMsg(getErrorMessage(err, 'Erro ao realizar cadastro de motorista. Verifique os dados.'))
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
            <h2 className="text-xl font-bold text-gray-900">Cadastro Enviado com Sucesso!</h2>
            <p className="text-sm text-gray-600">
              <strong>Cadastro recebido. Aguardando aprovação da equipe técnica.</strong>
            </p>
            <p className="text-xs text-gray-500 max-w-sm mx-auto">
              Nossa equipe de auditoria analisará seus documentos e sua CNH. Assim que aprovado, você poderá acessar o aplicativo do motorista com seu e-mail e senha.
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
              <Car className="w-5 h-5" />
            </div>
            <div>
              <CardTitle className="text-lg font-bold text-gray-900">
                Cadastro de Motorista Parceiro
              </CardTitle>
              <CardDescription className="text-xs text-gray-500">
                Junte-se à rede de transporte especializado em saúde pública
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
                label="Nome Completo"
                placeholder="Ex: Carlos Alberto da Silva"
                required
                value={formData.nome}
                onChange={(e) => setFormData({ ...formData, nome: e.target.value })}
              />
            </div>

            <div>
              <Input
                type="email"
                label="E-mail de Acesso"
                placeholder="carlos.motorista@gmail.com"
                required
                value={formData.email}
                onChange={(e) => setFormData({ ...formData, email: e.target.value })}
                helperText="Será o seu login no sistema"
              />
            </div>

            <div>
              <Input
                label="CPF"
                placeholder="000.000.000-00"
                required
                value={formData.cpf}
                onChange={(e) => setFormData({ ...formData, cpf: formatCPF(e.target.value) })}
              />
            </div>

            <div>
              <Input
                type="password"
                label="Senha de Acesso"
                placeholder="Mínimo 8 caracteres"
                required
                value={formData.senha}
                onChange={(e) => setFormData({ ...formData, senha: e.target.value })}
              />
            </div>

            <div>
              <Input
                type="password"
                label="Confirmar Senha"
                placeholder="Repita sua senha"
                required
                value={formData.confirmarSenha}
                onChange={(e) => setFormData({ ...formData, confirmarSenha: e.target.value })}
              />
            </div>

            <div>
              <Input
                label="Número da CNH"
                placeholder="12345678900"
                required
                value={formData.cnh}
                onChange={(e) => setFormData({ ...formData, cnh: e.target.value })}
              />
            </div>

            <div>
              <Select
                label="Categoria da CNH"
                required
                value={formData.cnhCategoria}
                onChange={(e) => setFormData({ ...formData, cnhCategoria: e.target.value })}
              >
                <option value="B">Categoria B (Carro de Passeio)</option>
                <option value="C">Categoria C (Caminhão/Veículo de Carga)</option>
                <option value="D">Categoria D (Vans e Micro-ônibus)</option>
                <option value="E">Categoria E (Veículos Articulados / Ônibus)</option>
              </Select>
            </div>

            <div>
              <Input
                type="date"
                label="Data de Validade da CNH"
                required
                value={formData.cnhValidade}
                onChange={(e) => setFormData({ ...formData, cnhValidade: e.target.value })}
              />
            </div>

            <div>
              <Input
                label="Telefone / WhatsApp"
                placeholder="(75) 99999-8888"
                required
                value={formData.telefone}
                onChange={(e) => setFormData({ ...formData, telefone: formatPhone(e.target.value) })}
              />
            </div>

            <div className="sm:col-span-2">
              <Input
                label="Chave PIX para Repasses Financeiros"
                placeholder="CPF, E-mail, Celular ou Chave Aleatória"
                value={formData.chavePix}
                onChange={(e) => setFormData({ ...formData, chavePix: e.target.value })}
                helperText="Opcional. Utilizada para os pagamentos automáticos de cada passageiro embarcado"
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
              Enviar Cadastro
            </Button>
          </div>
        </form>
      </Card>
    </div>
  )
}
