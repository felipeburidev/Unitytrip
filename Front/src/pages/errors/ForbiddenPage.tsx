import React from 'react'
import { useNavigate } from 'react-router-dom'
import { Button } from '../../components/ui/Button'
import { ShieldAlert, ArrowLeft, LayoutDashboard } from 'lucide-react'
import { useAuth } from '../../contexts/AuthContext'

export const ForbiddenPage: React.FC = () => {
  const navigate = useNavigate()
  const { user } = useAuth()

  const destination = user?.tipo === 'MOTORISTA' ? '/motorista/dashboard' : '/staff/dashboard'

  return (
    <div className="min-h-screen bg-gray-50 text-gray-900 flex items-center justify-center p-6 text-center">
      <div className="max-w-md w-full bg-white border border-gray-200 rounded-lg p-8 space-y-6 shadow-sm">
        <div className="w-12 h-12 rounded-full bg-red-50 text-red-600 mx-auto flex items-center justify-center">
          <ShieldAlert className="w-6 h-6" />
        </div>
        <div className="space-y-2">
          <span className="text-xs font-semibold px-2.5 py-0.5 rounded-full bg-red-50 text-red-700">
            Acesso Restrito
          </span>
          <h1 className="text-xl font-bold text-gray-900">Permissão Insuficiente</h1>
          <p className="text-xs md:text-sm text-gray-500">
            Você não possui permissão para acessar esta área ou recurso do sistema. Caso acredite que isto seja um engano, consulte o administrador da plataforma.
          </p>
        </div>
        <div className="flex items-center justify-center gap-3 pt-2">
          <Button variant="outline" size="sm" onClick={() => navigate(-1)} leftIcon={<ArrowLeft className="w-4 h-4" />}>
            Voltar
          </Button>
          <Button
            variant="primary"
            size="sm"
            onClick={() => navigate(destination)}
            leftIcon={<LayoutDashboard className="w-4 h-4" />}
          >
            Meu Painel
          </Button>
        </div>
      </div>
    </div>
  )
}
