import React, { useState, useEffect } from 'react'
import { PageHeader } from '../../components/layout/PageHeader'
import { Card } from '../../components/ui/Card'
import { CanalWhatsappCard } from '../../components/empresa/CanalWhatsappCard'
import { useAuth } from '../../contexts/AuthContext'
import { listarEmpresasPublicas } from '../../api/empresas'
import type { EmpresaPublica } from '../../types/empresa'
import {
  MessageSquare,
  ShieldCheck,
  Send,
  Clock,
  KeyRound,
  CheckCircle2,
  Building2,
  Sparkles,
} from 'lucide-react'

export const AtendimentosWhatsappPage: React.FC = () => {
  const { user } = useAuth()
  const isSuperAdmin = user?.perfil === 'SUPER_ADMIN'

  const [empresas, setEmpresas] = useState<EmpresaPublica[]>([])
  const [selectedEmpresaId, setSelectedEmpresaId] = useState<number>(user?.empresaId || 6)

  useEffect(() => {
    if (isSuperAdmin) {
      listarEmpresasPublicas()
        .then((data) => {
          if (data && data.length > 0) {
            setEmpresas(data)
            if (!user?.empresaId) {
              setSelectedEmpresaId(data[0].id)
            }
          }
        })
        .catch(() => {})
    }
  }, [isSuperAdmin, user?.empresaId])

  const empresaId = user?.empresaId || selectedEmpresaId || 6

  return (
    <div className="space-y-6">
      <PageHeader
        title="Canal de Notificações WhatsApp"
        subtitle="Gerencie a conexão do WhatsApp oficial para envio automático de avisos de viagem, códigos de embarque e notificações de atendimento aos pacientes."
        badge={
          <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-xs font-semibold bg-emerald-50 text-emerald-700 border border-emerald-200">
            <MessageSquare className="w-3 h-3 text-emerald-600" />
            Canal Oficial
          </span>
        }
      />

      {/* Super Admin Empresa Switcher */}
      {isSuperAdmin && empresas.length > 0 && (
        <Card className="p-4 border border-gray-200 bg-gray-50/50 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div className="flex items-center gap-2">
            <Building2 className="w-4 h-4 text-blue-600" />
            <span className="text-xs font-semibold text-gray-700">Organização Selecionada:</span>
          </div>
          <select
            value={selectedEmpresaId}
            onChange={(e) => setSelectedEmpresaId(Number(e.target.value))}
            className="text-xs rounded-lg border border-gray-200 bg-white px-3 py-1.5 font-medium text-gray-800 focus:outline-none focus:ring-1 focus:ring-blue-500 cursor-pointer"
          >
            {empresas.map((emp) => (
              <option key={emp.id} value={emp.id}>
                {emp.nome} ({emp.cidade}/{emp.estado})
              </option>
            ))}
          </select>
        </Card>
      )}

      {/* WhatsApp Pairing Card */}
      <CanalWhatsappCard empresaId={empresaId} />

      {/* How it works grid */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4 pt-2">
        <Card className="p-4 space-y-2.5 border border-gray-200 bg-white">
          <div className="w-8 h-8 rounded-lg bg-blue-50 text-blue-600 flex items-center justify-center">
            <KeyRound className="w-4 h-4" />
          </div>
          <h4 className="text-xs font-bold text-gray-900">Códigos de Embarque</h4>
          <p className="text-xs text-gray-500 leading-relaxed">
            Assim que a regulação aloca o paciente em uma viagem, o código de embarque único é enviado diretamente para o WhatsApp cadastrado.
          </p>
        </Card>

        <Card className="p-4 space-y-2.5 border border-gray-200 bg-white">
          <div className="w-8 h-8 rounded-lg bg-purple-50 text-purple-600 flex items-center justify-center">
            <Clock className="w-4 h-4" />
          </div>
          <h4 className="text-xs font-bold text-gray-900">Lembretes de Horário</h4>
          <p className="text-xs text-gray-500 leading-relaxed">
            Avisos automáticos de confirmação com antecedência, informando horário de saída, motorista escalado e ponto de encontro.
          </p>
        </Card>

        <Card className="p-4 space-y-2.5 border border-gray-200 bg-white">
          <div className="w-8 h-8 rounded-lg bg-emerald-50 text-emerald-600 flex items-center justify-center">
            <Send className="w-4 h-4" />
          </div>
          <h4 className="text-xs font-bold text-gray-900">Status em Tempo Real</h4>
          <p className="text-xs text-gray-500 leading-relaxed">
            Notificações instantâneas quando a viagem é iniciada ou quando o veículo se aproxima do ponto de embarque.
          </p>
        </Card>
      </div>
    </div>
  )
}
