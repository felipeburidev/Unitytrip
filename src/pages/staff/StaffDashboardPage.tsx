import React, { useState, useEffect } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { useAuth } from '../../contexts/AuthContext'
import { QuickStatsCard } from '../../components/layout/QuickStatsCard'
import { Card, CardHeader, CardTitle, CardDescription } from '../../components/ui/Card'
import { StatusBadge } from '../../components/feedback/StatusBadge'
import { Skeleton } from '../../components/ui/Skeleton'
import { AlertCircle, ArrowRight, UserCheck, Users, Clock, CheckCircle2, Building2, Route, UserPlus } from 'lucide-react'
import { listarPacientes } from '../../api/pacientes'
import { listarUsuarios } from '../../api/usuarios'
import { getPacienteBairroLocalidade } from './PacientesListPage'
import type { Paciente } from '../../types/paciente'
import type { Usuario } from '../../types/usuario'

export const StaffDashboardPage: React.FC = () => {
  const { user } = useAuth()
  const navigate = useNavigate()

  const [pacientes, setPacientes] = useState<Paciente[]>([])
  const [usuarios, setUsuarios] = useState<Usuario[]>([])
  const [isLoading, setIsLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)

  useEffect(() => {
    let isMounted = true
    async function load() {
      setIsLoading(true)
      try {
        const [p, u] = await Promise.all([
          listarPacientes().catch(() => []),
          listarUsuarios().catch(() => []),
        ])
        if (isMounted) { setPacientes(p || []); setUsuarios(u || []) }
      } catch {
        if (isMounted) setError('Não foi possível carregar todos os dados.')
      } finally {
        if (isMounted) setIsLoading(false)
      }
    }
    load()
    return () => { isMounted = false }
  }, [])

  const totalPacientes = pacientes.length
  const pendentes = pacientes.filter(p => p.status === 'PENDENTE_APROVACAO' || p.status === 'PENDENTE').length
  const aprovados = pacientes.filter(p => p.status === 'APROVADO').length
  const totalUsuarios = usuarios.length
  const recentes = [...pacientes]
    .sort((a, b) => {
      if (a.criadoEm && b.criadoEm) {
        const diff = new Date(b.criadoEm).getTime() - new Date(a.criadoEm).getTime()
        if (diff !== 0) return diff
      }
      return b.id - a.id
    })
    .slice(0, 5)

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="text-xl font-semibold text-gray-900">
            Olá, {user?.nome?.split(' ')[0] || 'Gestor'}
          </h1>
          <p className="text-sm text-gray-500 mt-0.5">
            Visão geral da operação de transporte em saúde.
          </p>
        </div>
        <Link
          to="/staff/pacientes"
          className="inline-flex items-center gap-1.5 text-sm font-medium text-blue-600 hover:text-blue-800 transition-colors"
        >
          Ver todos os pacientes
          <ArrowRight className="w-4 h-4" />
        </Link>
      </div>

      {error && (
        <div className="p-3 rounded-md bg-amber-50 border border-amber-200 text-amber-800 text-xs flex items-center gap-2">
          <AlertCircle className="w-4 h-4 text-amber-600 shrink-0" />
          {error}
        </div>
      )}

      {/* Metrics */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        {isLoading ? (
          <>
            <Skeleton className="h-24" />
            <Skeleton className="h-24" />
            <Skeleton className="h-24" />
            <Skeleton className="h-24" />
          </>
        ) : (
          <>
            <QuickStatsCard title="Pacientes" value={totalPacientes} icon={null} description="Total cadastrado" variant="blue" onClick={() => navigate('/staff/pacientes')} />
            <QuickStatsCard title="Aguardando" value={pendentes} icon={null} description="Pendentes de aprovação" variant="amber" onClick={() => navigate('/staff/pacientes')} />
            <QuickStatsCard title="Aprovados" value={aprovados} icon={null} description="Aptos para embarque" variant="emerald" onClick={() => navigate('/staff/pacientes')} />
            <QuickStatsCard title="Funcionários" value={totalUsuarios} icon={null} description="Equipe ativa" variant="purple" onClick={() => navigate('/staff/funcionarios')} />
          </>
        )}
      </div>

      {/* Shortcuts */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
        {[
          { to: '/staff/pacientes', icon: UserCheck, label: 'Pacientes', sub: 'Aprovações e fichas' },
          { to: '/staff/funcionarios', icon: UserPlus, label: 'Funcionários', sub: 'Equipe interna' },
          { to: user?.perfil === 'SUPER_ADMIN' ? '/staff/empresas' : '/staff/minha-empresa', icon: Building2, label: user?.perfil === 'SUPER_ADMIN' ? 'Empresas' : 'Minha Empresa', sub: 'Dados e contrato' },
          { to: '/staff/viagens', icon: Route, label: 'Viagens', sub: 'Despacho e embarques' },
        ].map(({ to, icon: Icon, label, sub }) => (
          <Link
            key={to}
            to={to}
            className="flex items-center gap-3 p-4 bg-white border border-gray-200 rounded-lg hover:border-blue-200 hover:bg-blue-50/40 transition-all group"
          >
            <Icon className="w-4 h-4 text-gray-400 group-hover:text-blue-500 transition-colors shrink-0" />
            <div className="text-left min-w-0">
              <p className="text-xs font-semibold text-gray-800 truncate">{label}</p>
              <p className="text-[11px] text-gray-400 truncate">{sub}</p>
            </div>
          </Link>
        ))}
      </div>

      {/* Recent Patients */}
      <Card>
        <CardHeader className="flex flex-row items-center justify-between">
          <div>
            <CardTitle>Cadastros recentes</CardTitle>
            <CardDescription>Últimos pacientes recebidos</CardDescription>
          </div>
          <Link
            to="/staff/pacientes"
            className="text-xs font-medium text-blue-600 hover:text-blue-800 flex items-center gap-1 transition-colors"
          >
            Ver todos <ArrowRight className="w-3 h-3" />
          </Link>
        </CardHeader>

        {isLoading ? (
          <div className="space-y-2 pt-1">
            <Skeleton className="h-10 w-full" />
            <Skeleton className="h-10 w-full" />
            <Skeleton className="h-10 w-full" />
          </div>
        ) : recentes.length === 0 ? (
          <p className="text-center py-8 text-sm text-gray-400">
            Nenhum paciente cadastrado ainda.
          </p>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead>
                <tr className="border-b border-gray-100 text-gray-400 font-medium">
                  <th className="pb-2 pr-4">Nome</th>
                  <th className="pb-2 pr-4">Telefone</th>
                  <th className="pb-2 pr-4 hidden sm:table-cell">Bairro</th>
                  <th className="pb-2 pr-4">Status</th>
                  <th className="pb-2 text-right">
                    <span className="sr-only">Ação</span>
                  </th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-50">
                {recentes.map((p) => (
                  <tr key={p.id} className="hover:bg-gray-50 transition-colors">
                    <td className="py-3 pr-4 font-medium text-gray-900">{p.nomeCompleto}</td>
                    <td className="py-3 pr-4 text-gray-500">{p.telefoneWhatsapp}</td>
                    <td className="py-3 pr-4 text-gray-500 hidden sm:table-cell">{getPacienteBairroLocalidade(p)}</td>
                    <td className="py-3 pr-4">
                      <StatusBadge status={p.status} />
                    </td>
                    <td className="py-3 text-right">
                      <Link
                        to="/staff/pacientes"
                        className="text-xs font-medium text-blue-600 hover:text-blue-800 transition-colors"
                      >
                        Ver
                      </Link>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </Card>
    </div>
  )
}
