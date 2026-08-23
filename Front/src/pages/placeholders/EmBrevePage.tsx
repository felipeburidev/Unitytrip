import React from 'react'
import { Card } from '../../components/ui/Card'
import { Sparkles, CalendarClock, ShieldCheck, CheckCircle2, Clock } from 'lucide-react'
import { PageHeader } from '../../components/layout/PageHeader'

export interface EmBrevePageProps {
  title?: string
  description?: string
  features?: string[]
}

export const EmBrevePage: React.FC<EmBrevePageProps> = ({
  title = 'Módulo em Desenvolvimento',
  description = 'Esta funcionalidade está sendo preparada para a próxima versão da plataforma UnityTrip.',
  features = [
    'Integração automatizada com WhatsApp para acompanhamento em tempo real',
    'Roteirização inteligente com múltiplos pontos de tratamento',
    'Histórico consolidado para prestação de contas aos órgãos de controle',
    'Relatórios detalhados de custos e repasses',
  ],
}) => {
  return (
    <div className="space-y-6">
      <PageHeader
        title={title}
        subtitle="Funcionalidade planejada para a próxima fase do roadmap"
        badge={
          <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-xs font-bold bg-purple-50 text-purple-700 border border-purple-200">
            <Clock className="w-3 h-3" />
            Em Breve
          </span>
        }
      />

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <Card className="lg:col-span-2 space-y-6">
          <div className="flex items-start gap-4">
            <div className="w-12 h-12 rounded-2xl bg-purple-50 text-purple-600 border border-purple-100 flex items-center justify-center shrink-0">
              <Sparkles className="w-6 h-6" />
            </div>
            <div>
              <h3 className="text-lg font-bold text-slate-900">{title}</h3>
              <p className="text-sm text-slate-500 mt-1 leading-relaxed">{description}</p>
            </div>
          </div>

          <div className="pt-4 border-t border-slate-100">
            <h4 className="text-xs font-bold text-slate-700 uppercase tracking-wider mb-3">
              O que estará disponível neste módulo:
            </h4>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              {features.map((feat, idx) => (
                <div
                  key={idx}
                  className="flex items-start gap-2.5 p-3 rounded-xl bg-slate-50 border border-slate-200/70"
                >
                  <CheckCircle2 className="w-4 h-4 text-purple-600 shrink-0 mt-0.5" />
                  <span className="text-xs text-slate-700 font-medium">{feat}</span>
                </div>
              ))}
            </div>
          </div>
        </Card>

        <Card className="space-y-4 bg-white border border-gray-200">
          <div className="w-9 h-9 rounded-lg bg-blue-50 text-blue-600 flex items-center justify-center">
            <CalendarClock className="w-5 h-5" />
          </div>
          <h4 className="text-sm font-semibold text-gray-900">Roadmap UnityTrip</h4>
          <p className="text-xs text-gray-500 leading-relaxed">
            Arquitetura pronta para acoplamento do backend Spring Boot sem necessidade de refatoração do frontend.
          </p>
          <div className="pt-3 border-t border-gray-100 flex items-center gap-2 text-xs text-emerald-600 font-medium">
            <ShieldCheck className="w-4 h-4" />
            <span>Compatibilidade garantida</span>
          </div>
        </Card>
      </div>
    </div>
  )
}

