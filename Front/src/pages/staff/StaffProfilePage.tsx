import React, { useState, useEffect } from 'react'
import { PageHeader } from '../../components/layout/PageHeader'
import { Card, CardHeader, CardTitle, CardDescription } from '../../components/ui/Card'
import { Button } from '../../components/ui/Button'
import { Badge } from '../../components/ui/Badge'
import { Skeleton } from '../../components/ui/Skeleton'
import { User, Mail, Shield, Building2, RefreshCw, AlertCircle, CheckCircle2 } from 'lucide-react'
import { obterMeuPerfilUsuario } from '../../api/usuarios'
import { useAuth } from '../../contexts/AuthContext'
import { getErrorMessage } from '../../utils/errors'
import type { Usuario } from '../../types/usuario'

export const StaffProfilePage: React.FC = () => {
  const { user: authUser } = useAuth()
  const [perfil, setPerfil] = useState<Usuario | null>(null)
  const [isLoading, setIsLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)

  const loadPerfil = async () => {
    setIsLoading(true)
    setError(null)
    try {
      const data = await obterMeuPerfilUsuario()
      setPerfil(data)
    } catch (err) {
      setError(getErrorMessage(err, 'Não foi possível carregar as informações do seu perfil.'))
    } finally {
      setIsLoading(false)
    }
  }

  useEffect(() => {
    loadPerfil()
  }, [])

  return (
    <div className="space-y-6 max-w-4xl">
      <PageHeader
        title="Meu Perfil de Usuário"
        subtitle="Informações da sua credencial e nível de permissão no UnityTrip."
        actions={
          <Button
            variant="outline"
            size="sm"
            onClick={loadPerfil}
            isLoading={isLoading}
            leftIcon={<RefreshCw className="w-3.5 h-3.5" />}
          >
            Atualizar
          </Button>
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
          <Skeleton className="h-32 w-full" />
        </Card>
      ) : perfil ? (
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          {/* User Avatar Card */}
          <Card className="text-center p-6 space-y-4">
            <div className="w-16 h-16 rounded-full bg-blue-100 text-blue-700 flex items-center justify-center font-bold text-xl mx-auto">
              {perfil.nome ? perfil.nome.charAt(0).toUpperCase() : 'U'}
            </div>
            <div>
              <h3 className="text-sm font-semibold text-gray-900">{perfil.nome}</h3>
              <p className="text-xs text-gray-500 mt-0.5">{perfil.email}</p>
            </div>
            <div className="pt-2 flex justify-center">
              <Badge variant="purple" dot>
                {perfil.perfil}
              </Badge>
            </div>
          </Card>

          {/* Details Card */}
          <Card className="md:col-span-2 space-y-4">
            <CardHeader className="pb-3 border-gray-100">
              <CardTitle className="text-sm font-semibold text-gray-900">Credenciais & Vínculo</CardTitle>
              <CardDescription className="text-xs text-gray-500">
                Escopo de permissão e organização vinculada
              </CardDescription>
            </CardHeader>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-xs">
              <div className="p-3.5 rounded-lg border border-gray-100 bg-gray-50/50">
                <span className="text-gray-400 font-medium block uppercase text-[10px]">
                  Identificador (ID)
                </span>
                <span className="font-semibold text-gray-800 text-sm mt-0.5 block font-mono">
                  #{perfil.id}
                </span>
              </div>

              <div className="p-3.5 rounded-lg border border-gray-100 bg-gray-50/50">
                <span className="text-gray-400 font-medium block uppercase text-[10px]">
                  Perfil de Acesso
                </span>
                <div className="flex items-center gap-1.5 font-semibold text-gray-800 text-sm mt-0.5">
                  <Shield className="w-3.5 h-3.5 text-violet-600" />
                  <span>{perfil.perfil}</span>
                </div>
              </div>

              <div className="sm:col-span-2 p-3.5 rounded-lg border border-gray-100 bg-gray-50/50">
                <span className="text-gray-400 font-medium block uppercase text-[10px]">
                  Vínculo Organizacional (Tenant)
                </span>
                <div className="flex items-center gap-2 font-semibold text-gray-800 text-sm mt-0.5">
                  <Building2 className="w-4 h-4 text-blue-600" />
                  <span>
                    {perfil.empresaId
                      ? `Empresa / Prefeitura #${perfil.empresaId}`
                      : 'Plataforma Global (SUPER_ADMIN)'}
                  </span>
                </div>
              </div>
            </div>
          </Card>
        </div>
      ) : null}
    </div>
  )
}

