import React, { useState, useEffect } from 'react'
import { Link } from 'react-router-dom'
import { PageHeader } from '../../components/layout/PageHeader'
import { Card, CardHeader, CardTitle, CardDescription } from '../../components/ui/Card'
import { Button } from '../../components/ui/Button'
import { StatusBadge } from '../../components/feedback/StatusBadge'
import { Skeleton } from '../../components/ui/Skeleton'
import {
  Building2,
  Mail,
  Phone,
  MapPin,
  ShieldCheck,
  RefreshCw,
  AlertCircle,
} from 'lucide-react'
import { useAuth } from '../../contexts/AuthContext'
import { buscarEmpresaPorId } from '../../api/empresas'
import { formatCNPJ, formatPhone } from '../../utils/formatters'
import { getErrorMessage } from '../../utils/errors'
import type { Empresa } from '../../types/empresa'

export const MinhaEmpresaPage: React.FC = () => {
  const { user } = useAuth()
  const [empresa, setEmpresa] = useState<Empresa | null>(null)
  const [isLoading, setIsLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)

  const loadEmpresa = async () => {
    if (!user?.empresaId) {
      setIsLoading(false)
      return
    }

    setIsLoading(true)
    setError(null)
    try {
      const data = await buscarEmpresaPorId(user.empresaId)
      setEmpresa(data)
    } catch (err) {
      setError(getErrorMessage(err, 'Não foi possível carregar os dados da empresa vinculada.'))
    } finally {
      setIsLoading(false)
    }
  }

  useEffect(() => {
    loadEmpresa()
  }, [user?.empresaId])

  if (!user?.empresaId) {
    return (
      <div className="space-y-6">
        <PageHeader
          title="Minha Empresa"
          subtitle="Informações da entidade contratante."
        />
        <Card className="p-8 text-center space-y-4">
          <div className="w-12 h-12 rounded-2xl bg-purple-50 text-purple-600 border border-purple-100 flex items-center justify-center mx-auto">
            <ShieldCheck className="w-6 h-6" />
          </div>
          <h3 className="text-base font-bold text-slate-900">Perfil de Super Administrador Global</h3>
          <p className="text-xs text-slate-500 max-w-md mx-auto">
            Sua conta possui acesso à gestão global de todas as empresas e prefeituras cadastradas na plataforma UnityTrip.
          </p>
          <Link to="/staff/empresas">
            <Button variant="primary" size="sm" className="bg-purple-600 hover:bg-purple-700">
              Ir para Gestão Global de Empresas
            </Button>
          </Link>
        </Card>
      </div>
    )
  }

  return (
    <div className="space-y-6">
      <PageHeader
        title={empresa?.nome || 'Minha Organização'}
        subtitle="Dados cadastrais e informações da organização vinculada."
        badge={empresa?.status ? <StatusBadge status={empresa.status} /> : undefined}
        actions={
          <Button
            variant="outline"
            size="sm"
            onClick={loadEmpresa}
            isLoading={isLoading}
            leftIcon={<RefreshCw className="w-3.5 h-3.5" />}
          >
            Atualizar
          </Button>
        }
      />

      {error && (
        <div className="p-4 rounded-xl bg-rose-50 border border-rose-200 text-rose-800 text-xs flex items-center gap-3">
          <AlertCircle className="w-5 h-5 text-rose-600 shrink-0" />
          <span>{error}</span>
        </div>
      )}

      {isLoading ? (
        <Card className="space-y-4 p-6 max-w-4xl">
          <Skeleton className="h-20 w-full" />
          <Skeleton className="h-40 w-full" />
        </Card>
      ) : empresa ? (
        <Card className="max-w-4xl space-y-6 border border-gray-200">
          <CardHeader className="pb-3 border-b border-gray-100">
            <div className="flex items-center gap-3">
              <div className="w-9 h-9 rounded-lg bg-blue-50 text-blue-600 flex items-center justify-center">
                <Building2 className="w-5 h-5" />
              </div>
              <div>
                <CardTitle className="text-base font-semibold text-gray-900">{empresa.nome}</CardTitle>
                <CardDescription className="text-xs text-gray-500">
                  Tipo: {empresa.tipo === 'PREFEITURA' ? 'Prefeitura Municipal / Secretaria' : 'Clínica Especializada'}
                </CardDescription>
              </div>
            </div>
          </CardHeader>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-xs">
            <div className="p-3.5 rounded-lg border border-gray-100 bg-gray-50/50">
              <span className="text-gray-400 font-medium block uppercase text-[10px]">
                CNPJ Cadastrado
              </span>
              <span className="font-semibold text-gray-800 text-sm mt-0.5 block font-mono">
                {formatCNPJ(empresa.cnpj)}
              </span>
            </div>

            <div className="p-3.5 rounded-lg border border-gray-100 bg-gray-50/50">
              <span className="text-gray-400 font-medium block uppercase text-[10px]">
                Localização
              </span>
              <div className="flex items-center gap-1.5 font-semibold text-gray-800 text-sm mt-0.5">
                <MapPin className="w-3.5 h-3.5 text-gray-400" />
                <span>{empresa.cidade} - {empresa.estado}</span>
              </div>
            </div>

            <div className="p-3.5 rounded-lg border border-gray-100 bg-gray-50/50">
              <span className="text-gray-400 font-medium block uppercase text-[10px]">
                E-mail de Contato
              </span>
              <div className="flex items-center gap-1.5 font-semibold text-gray-800 text-sm mt-0.5">
                <Mail className="w-3.5 h-3.5 text-gray-400" />
                <span>{empresa.emailContato || 'Não informado'}</span>
              </div>
            </div>

            <div className="p-3.5 rounded-lg border border-gray-100 bg-gray-50/50">
              <span className="text-gray-400 font-medium block uppercase text-[10px]">
                Telefone / WhatsApp
              </span>
              <div className="flex items-center gap-1.5 font-semibold text-gray-800 text-sm mt-0.5">
                <Phone className="w-3.5 h-3.5 text-gray-400" />
                <span>{empresa.telefoneContato ? formatPhone(empresa.telefoneContato) : 'Não informado'}</span>
              </div>
            </div>
          </div>
        </Card>
      ) : null}
    </div>
  )
}
