import React, { useState } from 'react'
import { useNavigate, useLocation, Link } from 'react-router-dom'
import { useAuth } from '../../contexts/AuthContext'
import { Input } from '../../components/ui/Input'
import { Building2, Car, UserCheck, AlertCircle, ArrowRight, CheckCircle, ShieldCheck } from 'lucide-react'
import { formatCPF, unmask } from '../../utils/formatters'
import { getErrorMessage } from '../../utils/errors'
import { toast } from 'sonner'

export const LoginPage: React.FC = () => {
  const { loginStaff, loginDriver } = useAuth()
  const navigate = useNavigate()
  const location = useLocation()

  // 1. "Paciente" selecionado por padrão
  const [loginType, setLoginType] = useState<'paciente' | 'staff' | 'motorista'>('paciente')
  
  // Staff & Motorista fields
  const [email, setEmail] = useState('')
  const [senha, setSenha] = useState('')

  // Paciente fields
  const [cpfPaciente, setCpfPaciente] = useState('')
  const [dataNascPaciente, setDataNascPaciente] = useState('')

  const [errorMsg, setErrorMsg] = useState<string | null>(null)
  const [isLoading, setIsLoading] = useState(false)

  const from = (location.state as any)?.from?.pathname

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    setErrorMsg(null)

    if (loginType === 'paciente') {
      const rawCpf = unmask(cpfPaciente)
      if (rawCpf.length !== 11) {
        setErrorMsg('Informe um CPF válido com 11 dígitos.')
        return
      }

      setIsLoading(true)
      try {
        // Fluxo de consulta do paciente pelo CPF
        toast.info('Consultando solicitações vinculadas ao seu CPF...')
        navigate('/cadastro/paciente')
      } catch (err: any) {
        setErrorMsg(getErrorMessage(err, 'Não foi possível localizar o cadastro deste paciente.'))
      } finally {
        setIsLoading(false)
      }
      return
    }

    if (!email.trim() || !senha.trim()) {
      setErrorMsg('Preencha seu e-mail e senha.')
      return
    }

    setIsLoading(true)
    try {
      if (loginType === 'staff') {
        await loginStaff({ email: email.trim(), senha })
        navigate(from || '/staff/dashboard', { replace: true })
      } else {
        await loginDriver({ email: email.trim(), senha })
        navigate(from || '/motorista/dashboard', { replace: true })
      }
    } catch (err: any) {
      if (err?.response?.status === 403) {
        if (loginType === 'motorista') {
          setErrorMsg('Cadastro em análise. Seu cadastro de motorista precisa ser aprovado pelo Administrador da plataforma antes do primeiro acesso.')
        } else {
          setErrorMsg('Acesso não autorizado. Sua conta institucional pode estar inativa ou pendente de aprovação.')
        }
      } else if (err?.response?.status === 401) {
        setErrorMsg('E-mail ou senha incorretos. Verifique suas credenciais e tente novamente.')
      } else {
        setErrorMsg(
          getErrorMessage(err, 'Não foi possível realizar o login. Tente novamente mais tarde.')
        )
      }
    } finally {
      setIsLoading(false)
    }
  }

  return (
    <div className="w-full max-w-4xl mx-auto grid grid-cols-1 lg:grid-cols-2 gap-0 rounded-xl border border-gray-200 overflow-hidden bg-white shadow-sm">
      {/* Left panel — context */}
      <div className="hidden lg:flex flex-col justify-between bg-gray-50 border-r border-gray-100 p-10">
        <div>
          <span className="text-blue-600 font-bold text-2xl">●</span>
          <span className="ml-2 text-gray-900 font-semibold text-lg tracking-tight">UnityTrip</span>
        </div>

        <div className="space-y-6">
          <div>
            <h2 className="text-xl font-bold text-gray-900 leading-snug">
              Gestão de transporte<br />em saúde pública.
            </h2>
            <p className="text-sm text-gray-500 mt-2 leading-relaxed">
              Conectando pacientes, prefeituras, clínicas e motoristas parceiros para garantir
              o acesso pontual aos tratamentos de saúde.
            </p>
          </div>

          <ul className="space-y-2.5">
            {[
              'Acompanhamento de viagens e transportes de saúde',
              'Validação segura de embarque por código verbal',
              'Aprovação transparente com conformidade à LGPD',
              'Isolamento e controle por município',
            ].map((item) => (
              <li key={item} className="flex items-center gap-2.5 text-xs text-gray-600">
                <CheckCircle className="w-3.5 h-3.5 text-blue-500 shrink-0" />
                {item}
              </li>
            ))}
          </ul>
        </div>

        <p className="text-xs text-gray-400">© {new Date().getFullYear()} UnityTrip</p>
      </div>

      {/* Right panel — form */}
      <div className="flex flex-col justify-center p-8 sm:p-10">
        <div className="mb-6">
          <h1 className="text-2xl font-bold text-gray-900 tracking-tight">Acessar Conta</h1>
          <p className="text-sm text-gray-500 mt-1">
            {loginType === 'paciente'
              ? 'Identifique-se com seu CPF para consultar suas viagens.'
              : loginType === 'staff'
              ? 'Acesse com seu e-mail institucional de gestão.'
              : 'Acesse com seus dados de motorista credenciado.'}
          </p>
        </div>

        {/* 3-Option Type Selector */}
        <div className="grid grid-cols-3 gap-1.5 mb-6 p-1 bg-gray-100 rounded-lg">
          <button
            type="button"
            onClick={() => { setLoginType('paciente'); setErrorMsg(null) }}
            className={`flex items-center justify-center gap-1.5 py-2 px-2 rounded-md text-xs font-semibold transition-all ${
              loginType === 'paciente'
                ? 'bg-white text-blue-700 shadow-sm border border-gray-200'
                : 'text-gray-500 hover:text-gray-700'
            }`}
          >
            <UserCheck className="w-3.5 h-3.5" />
            Paciente
          </button>

          <button
            type="button"
            onClick={() => { setLoginType('staff'); setErrorMsg(null) }}
            className={`flex items-center justify-center gap-1.5 py-2 px-2 rounded-md text-xs font-semibold transition-all ${
              loginType === 'staff'
                ? 'bg-white text-blue-700 shadow-sm border border-gray-200'
                : 'text-gray-500 hover:text-gray-700'
            }`}
          >
            <Building2 className="w-3.5 h-3.5" />
            Empresa
          </button>

          <button
            type="button"
            onClick={() => { setLoginType('motorista'); setErrorMsg(null) }}
            className={`flex items-center justify-center gap-1.5 py-2 px-2 rounded-md text-xs font-semibold transition-all ${
              loginType === 'motorista'
                ? 'bg-white text-blue-700 shadow-sm border border-gray-200'
                : 'text-gray-500 hover:text-gray-700'
            }`}
          >
            <Car className="w-3.5 h-3.5" />
            Motorista
          </button>
        </div>

        {/* Error */}
        {errorMsg && (
          <div className="mb-4 p-3 rounded-md bg-red-50 border border-red-100 text-red-700 text-xs flex items-start gap-2">
            <AlertCircle className="w-3.5 h-3.5 shrink-0 mt-0.5" />
            <span>{errorMsg}</span>
          </div>
        )}

        {/* Form */}
        <form onSubmit={handleSubmit} className="space-y-4">
          {loginType === 'paciente' ? (
            <>
              <div className="space-y-1.5">
                <label className="block text-xs font-medium text-gray-700">CPF do Paciente</label>
                <input
                  type="text"
                  value={cpfPaciente}
                  onChange={(e) => setCpfPaciente(formatCPF(e.target.value))}
                  placeholder="000.000.000-00"
                  required
                  maxLength={14}
                  className="w-full px-3 py-2 text-sm border border-gray-200 rounded-md bg-white text-gray-900 placeholder-gray-400 focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent transition font-mono"
                />
              </div>

              <div className="space-y-1.5">
                <label className="block text-xs font-medium text-gray-700">Data de Nascimento (Opcional)</label>
                <input
                  type="date"
                  value={dataNascPaciente}
                  onChange={(e) => setDataNascPaciente(e.target.value)}
                  className="w-full px-3 py-2 text-sm border border-gray-200 rounded-md bg-white text-gray-900 placeholder-gray-400 focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent transition"
                />
              </div>
            </>
          ) : (
            <>
              <div className="space-y-1.5">
                <label className="block text-xs font-medium text-gray-700">E-mail</label>
                <input
                  type="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder={loginType === 'staff' ? 'gestora@prefeitura.gov.br' : 'carlos@email.com'}
                  required
                  autoComplete="email"
                  className="w-full px-3 py-2 text-sm border border-gray-200 rounded-md bg-white text-gray-900 placeholder-gray-400 focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent transition"
                />
              </div>

              <div className="space-y-1.5">
                <label className="block text-xs font-medium text-gray-700">Senha</label>
                <input
                  type="password"
                  value={senha}
                  onChange={(e) => setSenha(e.target.value)}
                  placeholder="••••••••"
                  required
                  autoComplete="current-password"
                  className="w-full px-3 py-2 text-sm border border-gray-200 rounded-md bg-white text-gray-900 placeholder-gray-400 focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent transition"
                />
              </div>
            </>
          )}

          <button
            type="submit"
            disabled={isLoading}
            className="w-full flex items-center justify-center gap-2 py-2.5 rounded-md bg-blue-600 hover:bg-blue-700 disabled:opacity-60 text-white text-sm font-semibold transition-colors mt-2"
          >
            {isLoading ? (
              <span className="w-4 h-4 border-2 border-white/30 border-t-white rounded-full animate-spin" />
            ) : (
              <>
                {loginType === 'paciente'
                  ? 'Acessar como Paciente'
                  : loginType === 'staff'
                  ? 'Entrar no painel da empresa'
                  : 'Entrar como motorista'}
                <ArrowRight className="w-4 h-4" />
              </>
            )}
          </button>
        </form>

        {/* Dynamic / Contextual Registration Callout */}
        <div className="mt-8 pt-6 border-t border-gray-100 text-center">
          {loginType === 'paciente' ? (
            <div>
              <p className="text-xs text-gray-500 mb-1.5">Não possui cadastro de paciente?</p>
              <Link
                to="/cadastro/paciente"
                className="text-xs font-semibold text-blue-600 hover:text-blue-800 transition-colors inline-flex items-center gap-1"
              >
                Cadastre-se para solicitar transporte <ArrowRight className="w-3.5 h-3.5" />
              </Link>
            </div>
          ) : (
            <div>
              <p className="text-xs text-gray-400 mb-2">Ainda não tem cadastro?</p>
              <div className="flex flex-wrap items-center justify-center gap-3 text-xs font-medium text-blue-600">
                <Link to="/cadastro/empresa" className="hover:text-blue-800 transition-colors">
                  Cadastrar empresa
                </Link>
                <span className="text-gray-200">|</span>
                <Link to="/cadastro/motorista" className="hover:text-blue-800 transition-colors">
                  Cadastrar motorista
                </Link>
                <span className="text-gray-200">|</span>
                <Link to="/cadastro/paciente" className="hover:text-blue-800 transition-colors">
                  Cadastrar paciente
                </Link>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  )
}
