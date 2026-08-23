import React, { useState, useEffect } from 'react'
import { PageHeader } from '../../components/layout/PageHeader'
import { Card, CardHeader, CardTitle, CardDescription } from '../../components/ui/Card'
import { Button } from '../../components/ui/Button'
import { Skeleton } from '../../components/ui/Skeleton'
import {
  DollarSign,
  TrendingUp,
  ShieldCheck,
  RefreshCw,
  AlertCircle,
  HelpCircle,
  CheckCircle2,
  Receipt,
} from 'lucide-react'
import { obterGanhosMotorista } from '../../api/viagens'
import { formatCurrency } from '../../utils/formatters'
import { getErrorMessage } from '../../utils/errors'
import type { MotoristaGanhos } from '../../types/viagem'

export const MotoristaGanhosPage: React.FC = () => {
  const [ganhos, setGanhos] = useState<MotoristaGanhos | null>(null)
  const [isLoading, setIsLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)

  const loadGanhos = async () => {
    setIsLoading(true)
    setError(null)
    try {
      const data = await obterGanhosMotorista()
      if (typeof data === 'number') {
        setGanhos({ totalRepasses: data })
      } else {
        setGanhos(data)
      }
    } catch (err) {
      setError(getErrorMessage(err, 'Não foi possível carregar os ganhos do motorista.'))
    } finally {
      setIsLoading(false)
    }
  }

  useEffect(() => {
    loadGanhos()
  }, [])

  return (
    <div className="space-y-6">
      <PageHeader
        title="Meus Ganhos & Repasses"
        subtitle="Extrato ao vivo de repasses garantidos por passageiros embarcados."
        actions={
          <Button
            variant="outline"
            size="sm"
            onClick={loadGanhos}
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

      {/* Main Stats Card */}
      {isLoading ? (
        <Skeleton className="h-40 w-full" />
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          <Card className="md:col-span-2 p-6 bg-white border border-gray-200 space-y-4">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2 text-xs font-semibold text-gray-700 uppercase tracking-wider">
                <Receipt className="w-4 h-4 text-emerald-600" />
                <span>Total Acumulado em Repasses</span>
              </div>
              <span className="text-[11px] font-medium px-2 py-0.5 rounded-full bg-emerald-50 text-emerald-700">
                Soma ao Vivo
              </span>
            </div>

            <div>
              <p className="text-3xl sm:text-4xl font-bold text-gray-900 tracking-tight">
                {formatCurrency(ganhos?.totalRepasses || 0)}
              </p>
              <p className="text-xs text-gray-500 mt-1">
                Calculado a partir de todos os passageiros com código de embarque validado
              </p>
            </div>

            <div className="pt-3 border-t border-gray-100 flex items-center gap-2 text-xs text-emerald-600 font-medium">
              <CheckCircle2 className="w-4 h-4" />
              <span>Garantia de repasse automático pela plataforma UnityTrip</span>
            </div>
          </Card>

          <Card className="p-6 space-y-3 flex flex-col justify-between">
            <div>
              <div className="flex items-center gap-2 text-sky-600 mb-2">
                <HelpCircle className="w-5 h-5" />
                <h4 className="text-sm font-bold text-slate-900">Como funciona o cálculo?</h4>
              </div>
              <p className="text-xs text-slate-500 leading-relaxed">
                Cada prefeitura ou clínica possui um valor padrão contratado por passageiro. No momento da validação do código, o repasse líquido é computado para o motorista parceiro.
              </p>
            </div>
            <div className="p-3 rounded-xl bg-slate-50 border border-slate-100 text-[11px] font-mono text-slate-600">
              repasse = valorContrato × (1 - comissao)
            </div>
          </Card>
        </div>
      )}
    </div>
  )
}

