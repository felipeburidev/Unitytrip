import React, { useState, useEffect } from 'react'
import { PageHeader } from '../../components/layout/PageHeader'
import { Card } from '../../components/ui/Card'
import { Input } from '../../components/ui/Input'
import { Select } from '../../components/ui/Select'
import { Button } from '../../components/ui/Button'
import { Modal } from '../../components/ui/Modal'
import { Badge } from '../../components/ui/Badge'
import { EmptyState } from '../../components/feedback/EmptyState'
import { Skeleton } from '../../components/ui/Skeleton'
import {
  Users,
  UserPlus,
  Mail,
  RefreshCw,
  AlertCircle,
  Lock,
  CheckCircle2,
} from 'lucide-react'
import { listarUsuarios, criarUsuario } from '../../api/usuarios'
import { useAuth } from '../../contexts/AuthContext'
import { getErrorMessage } from '../../utils/errors'
import type { Usuario } from '../../types/usuario'
import type { UserRole } from '../../types/auth'
import { toast } from 'sonner'

export const UsuariosListPage: React.FC = () => {
  const { user: currentUser } = useAuth()
  const [funcionarios, setFuncionarios] = useState<Usuario[]>([])
  const [isLoading, setIsLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)

  // Create Modal state
  const [isCreateOpen, setIsCreateOpen] = useState(false)
  const [isSubmitting, setIsSubmitting] = useState(false)
  const [modalError, setModalError] = useState<string | null>(null)

  const [formData, setFormData] = useState({
    nome: '',
    email: '',
    senha: '',
    perfil: 'OPERADOR' as UserRole,
    empresaId: currentUser?.empresaId ? String(currentUser.empresaId) : '',
  })

  const isSuperAdmin = currentUser?.perfil === 'SUPER_ADMIN'

  const loadFuncionarios = async () => {
    setIsLoading(true)
    setError(null)
    try {
      const data = await listarUsuarios()
      setFuncionarios(data || [])
    } catch (err) {
      setError(getErrorMessage(err, 'Não foi possível carregar a lista de funcionários.'))
    } finally {
      setIsLoading(false)
    }
  }

  useEffect(() => {
    loadFuncionarios()
  }, [])

  const handleCreateFuncionario = async (e: React.FormEvent) => {
    e.preventDefault()
    setModalError(null)

    if (formData.senha.length < 8) {
      setModalError('A senha deve ter no mínimo 8 caracteres.')
      return
    }

    setIsSubmitting(true)

    try {
      const payload = {
        nome: formData.nome.trim(),
        email: formData.email.trim().toLowerCase(),
        senha: formData.senha,
        perfil: formData.perfil,
        empresaId: isSuperAdmin && formData.empresaId ? parseInt(formData.empresaId, 10) : currentUser?.empresaId || undefined,
      }

      const novo = await criarUsuario(payload)
      setFuncionarios((prev) => [novo, ...prev])
      toast.success('Funcionário cadastrado com sucesso.')
      setIsCreateOpen(false)
      setFormData({
        nome: '',
        email: '',
        senha: '',
        perfil: 'OPERADOR',
        empresaId: currentUser?.empresaId ? String(currentUser.empresaId) : '',
      })
    } catch (err) {
      setModalError(getErrorMessage(err, 'Erro ao cadastrar funcionário. Verifique se o e-mail já existe.'))
    } finally {
      setIsSubmitting(false)
    }
  }

  const getPerfilBadge = (perfil?: UserRole) => {
    switch (perfil) {
      case 'SUPER_ADMIN':
        return <Badge variant="purple" dot>Super Admin</Badge>
      case 'ADMIN_EMPRESA':
        return <Badge variant="info" dot>Admin Empresa</Badge>
      case 'REGULADOR':
        return <Badge variant="warning" dot>Regulador</Badge>
      case 'OPERADOR':
      default:
        return <Badge variant="default" dot>Operador</Badge>
    }
  }

  return (
    <div className="space-y-6">
      {/* Header */}
      <PageHeader
        title="Funcionários & Equipe"
        subtitle={
          isSuperAdmin
            ? 'Visualização global de todos os funcionários e operadores da plataforma UnityTrip.'
            : 'Membros da equipe e operadores cadastrados para a sua empresa.'
        }
        badge={
          <span className="text-xs font-semibold px-2.5 py-0.5 rounded-full bg-blue-50 text-blue-700">
            {funcionarios.length} {funcionarios.length === 1 ? 'Funcionário' : 'Funcionários'}
          </span>
        }
        actions={
          <div className="flex items-center gap-2">
            <Button
              variant="outline"
              size="sm"
              onClick={loadFuncionarios}
              isLoading={isLoading}
              leftIcon={<RefreshCw className="w-3.5 h-3.5" />}
            >
              Atualizar
            </Button>
            <Button
              variant="primary"
              size="sm"
              onClick={() => {
                setModalError(null)
                setIsCreateOpen(true)
              }}
              leftIcon={<UserPlus className="w-4 h-4" />}
            >
              Novo Funcionário
            </Button>
          </div>
        }
      />

      {error && (
        <div className="p-3 rounded-md bg-red-50 border border-red-100 text-red-700 text-xs flex items-center gap-2">
          <AlertCircle className="w-4 h-4 text-red-500 shrink-0" />
          <span>{error}</span>
        </div>
      )}

      {/* Funcionarios Table */}
      {isLoading ? (
        <Card className="space-y-3 p-6">
          <Skeleton className="h-10 w-full" />
          <Skeleton className="h-12 w-full" />
          <Skeleton className="h-12 w-full" />
        </Card>
      ) : funcionarios.length === 0 ? (
        <EmptyState
          icon={<Users className="w-7 h-7" />}
          title="Nenhum funcionário cadastrado"
          description="Cadastre operadores e gestores para gerenciar a logística da sua empresa."
          action={
            <Button
              variant="primary"
              size="sm"
              onClick={() => setIsCreateOpen(true)}
              leftIcon={<UserPlus className="w-4 h-4" />}
            >
              Cadastrar Primeiro Funcionário
            </Button>
          }
        />
      ) : (
        <Card className="p-0 overflow-hidden border border-gray-200">
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="bg-gray-50 border-b border-gray-100 text-gray-500 font-medium">
                <tr>
                  <th className="py-3 px-4">Nome do Funcionário</th>
                  <th className="py-3 px-4">E-mail de Acesso</th>
                  <th className="py-3 px-4">Perfil</th>
                  {isSuperAdmin && <th className="py-3 px-4">Empresa (ID)</th>}
                  <th className="py-3 px-4 text-right">Status</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-100 font-medium text-gray-700">
                {funcionarios.map((u) => (
                  <tr key={u.id} className="hover:bg-gray-50 transition-colors">
                    <td className="py-3.5 px-4">
                      <div className="flex items-center gap-2.5">
                        <div className="w-7 h-7 rounded-full bg-blue-100 text-blue-700 flex items-center justify-center font-semibold text-xs shrink-0">
                          {u.nome?.charAt(0).toUpperCase()}
                        </div>
                        <div>
                          <span className="font-semibold text-gray-900 text-xs block">{u.nome}</span>
                          <span className="text-[10px] text-gray-400">ID #{u.id}</span>
                        </div>
                      </div>
                    </td>
                    <td className="py-3.5 px-4">
                      <div className="flex items-center gap-1.5 text-gray-600">
                        <Mail className="w-3.5 h-3.5 text-gray-400" />
                        <span>{u.email}</span>
                      </div>
                    </td>
                    <td className="py-3.5 px-4">{getPerfilBadge(u.perfil)}</td>
                    {isSuperAdmin && (
                      <td className="py-3.5 px-4">
                        {u.empresaId ? (
                          <span className="font-medium text-gray-800">Empresa #{u.empresaId}</span>
                        ) : (
                          <span className="text-violet-600 font-medium">Plataforma Global</span>
                        )}
                      </td>
                    )}
                    <td className="py-3.5 px-4 text-right">
                      <span className="inline-flex items-center gap-1 text-[11px] font-medium text-emerald-700 bg-emerald-50 px-2 py-0.5 rounded-full">
                        <CheckCircle2 className="w-3 h-3" />
                        Ativo
                      </span>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </Card>
      )}

      {/* Create Funcionario Modal */}
      <Modal
        isOpen={isCreateOpen}
        onClose={() => setIsCreateOpen(false)}
        title="Cadastrar Novo Funcionário"
        description="Adicione um novo colaborador com acesso ao painel do UnityTrip."
        size="md"
        footer={
          <>
            <Button
              variant="outline"
              size="sm"
              onClick={() => setIsCreateOpen(false)}
              disabled={isSubmitting}
            >
              Cancelar
            </Button>
            <Button
              variant="primary"
              size="sm"
              type="submit"
              form="create-user-form"
              isLoading={isSubmitting}
            >
              Salvar Funcionário
            </Button>
          </>
        }
      >
        <form id="create-user-form" onSubmit={handleCreateFuncionario} className="space-y-4 text-left">
          {modalError && (
            <div className="p-3 rounded-md bg-red-50 border border-red-100 text-red-700 text-xs flex items-center gap-2">
              <AlertCircle className="w-4 h-4 shrink-0 text-red-500" />
              <span>{modalError}</span>
            </div>
          )}

          <div>
            <Input
              label="Nome Completo"
              placeholder="Ex: João Santana"
              required
              value={formData.nome}
              onChange={(e) => setFormData({ ...formData, nome: e.target.value })}
            />
          </div>

          <div>
            <Input
              type="email"
              label="E-mail"
              placeholder="joao@empresa.com.br"
              required
              leftIcon={<Mail className="w-4 h-4" />}
              value={formData.email}
              onChange={(e) => setFormData({ ...formData, email: e.target.value })}
            />
          </div>

          <div>
            <Input
              type="password"
              label="Senha Inicial (Mínimo 8 caracteres)"
              placeholder="••••••••"
              required
              leftIcon={<Lock className="w-4 h-4" />}
              value={formData.senha}
              onChange={(e) => setFormData({ ...formData, senha: e.target.value })}
            />
          </div>

          <div>
            <Select
              label="Perfil de Acesso"
              required
              value={formData.perfil}
              onChange={(e) => setFormData({ ...formData, perfil: e.target.value as UserRole })}
            >
              <option value="OPERADOR">Operador (Acesso a Pacientes e Viagens)</option>
              <option value="ADMIN_EMPRESA">Administrador da Empresa (Gestão Completa do Tenant)</option>
              <option value="REGULADOR">Regulador (Validação Médica e Autorização)</option>
              {isSuperAdmin && <option value="SUPER_ADMIN">Super Administrador (Global)</option>}
            </Select>
          </div>

          {isSuperAdmin && (
            <div>
              <Input
                label="ID da Empresa Vinculada (Opcional se Super Admin)"
                placeholder="Ex: 2"
                helperText="Deixe em branco apenas se o funcionário for outro Super Admin global."
                value={formData.empresaId}
                onChange={(e) => setFormData({ ...formData, empresaId: e.target.value })}
              />
            </div>
          )}
        </form>
      </Modal>
    </div>
  )
}
