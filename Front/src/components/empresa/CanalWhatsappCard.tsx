import React, { useState, useEffect, useRef } from 'react'
import { Card, CardHeader, CardTitle, CardDescription } from '../ui/Card'
import { Button } from '../ui/Button'
import {
  MessageSquare,
  QrCode,
  CheckCircle2,
  AlertCircle,
  RefreshCw,
  PowerOff,
  Smartphone,
  ShieldCheck,
  Loader2,
} from 'lucide-react'
import {
  consultarCanalWhatsapp,
  iniciarConexaoWhatsapp,
  obterQrCodeWhatsapp,
  encerrarConexaoWhatsapp,
} from '../../api/whatsapp'
import { formatPhone } from '../../utils/formatters'
import { getErrorMessage } from '../../utils/errors'
import type { WhatsappStatus } from '../../types/whatsapp'
import { toast } from 'sonner'

interface CanalWhatsappCardProps {
  empresaId: number
}

export const CanalWhatsappCard: React.FC<CanalWhatsappCardProps> = ({ empresaId }) => {
  const [status, setStatus] = useState<WhatsappStatus>('DESCONECTADO')
  const [qr, setQr] = useState<string | null>(null)
  const [numero, setNumero] = useState<string | null>(null)
  const [isLoading, setIsLoading] = useState(true)
  const [isActionLoading, setIsActionLoading] = useState(false)
  const [errorMsg, setErrorMsg] = useState<string | null>(null)

  const pollingRef = useRef<ReturnType<typeof setInterval> | null>(null)

  const stopPolling = () => {
    if (pollingRef.current) {
      clearInterval(pollingRef.current)
      pollingRef.current = null
    }
  }

  const checkInitialStatus = async () => {
    setIsLoading(true)
    setErrorMsg(null)
    try {
      const canal = await consultarCanalWhatsapp(empresaId)
      if (canal.statusConexao === 'CONECTADO') {
        setStatus('CONECTADO')
        setNumero(canal.numeroConectado || null)
      } else if (canal.statusConexao === 'AGUARDANDO_QR') {
        setStatus('AGUARDANDO_QR')
        iniciarPolling()
      } else {
        setStatus('DESCONECTADO')
      }
    } catch (err: any) {
      if (err.response?.status === 503) {
        setErrorMsg('Serviço de WhatsApp inicializando. Tente em alguns instantes.')
      } else {
        // Not configured or disconnected
        setStatus('DESCONECTADO')
      }
    } finally {
      setIsLoading(false)
    }
  }

  useEffect(() => {
    checkInitialStatus()
    return () => {
      stopPolling()
    }
  }, [empresaId])

  const iniciarPolling = () => {
    stopPolling()

    const poll = async () => {
      try {
        const data = await obterQrCodeWhatsapp(empresaId)
        setStatus(data.status)
        setQr(data.qr || null)
        if (data.numero) {
          setNumero(data.numero)
        }

        if (data.status === 'CONECTADO') {
          stopPolling()
          toast.success('WhatsApp pareado com sucesso!')
        }
      } catch (err: any) {
        if (err.response?.status === 503) {
          setErrorMsg('O serviço de WhatsApp está inicializando. Aguarde alguns instantes...')
        }
      }
    }

    // Run first check immediately
    poll()
    pollingRef.current = setInterval(poll, 2500)
  }

  const handleConectar = async () => {
    setIsActionLoading(true)
    setErrorMsg(null)
    try {
      await iniciarConexaoWhatsapp(empresaId)
      setStatus('AGUARDANDO_QR')
      iniciarPolling()
    } catch (err: any) {
      if (err.response?.status === 503) {
        setErrorMsg('O serviço de WhatsApp está temporariamente indisponível. Tente novamente em instantes.')
      } else {
        setErrorMsg(getErrorMessage(err, 'Erro ao iniciar pareamento do WhatsApp.'))
      }
    } finally {
      setIsActionLoading(false)
    }
  }

  const handleDesconectar = async () => {
    if (!window.confirm('Deseja realmente desconectar o canal oficial do WhatsApp?')) return

    setIsActionLoading(true)
    setErrorMsg(null)
    stopPolling()
    try {
      await encerrarConexaoWhatsapp(empresaId)
      setStatus('DESCONECTADO')
      setQr(null)
      setNumero(null)
      toast.info('Canal do WhatsApp desconectado.')
    } catch (err: any) {
      if (err.response?.status === 503) {
        setErrorMsg('O serviço de WhatsApp está temporariamente indisponível. Tente novamente em instantes.')
      } else {
        setErrorMsg(getErrorMessage(err, 'Erro ao desconectar WhatsApp.'))
      }
    } finally {
      setIsActionLoading(false)
    }
  }

  return (
    <Card className="max-w-4xl space-y-6">
      <CardHeader className="pb-3 border-gray-100">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            <div className="w-9 h-9 rounded-lg bg-emerald-50 text-emerald-600 flex items-center justify-center">
              <MessageSquare className="w-5 h-5" />
            </div>
            <div>
              <CardTitle className="text-base font-semibold text-gray-900">
                Canal de Notificações WhatsApp
              </CardTitle>
              <CardDescription className="text-xs text-gray-500">
                Envio automático de avisos de viagem e códigos de embarque aos pacientes
              </CardDescription>
            </div>
          </div>

          <div>
            {status === 'CONECTADO' && (
              <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-semibold bg-emerald-50 text-emerald-700 border border-emerald-200">
                <CheckCircle2 className="w-3.5 h-3.5" />
                Conectado
              </span>
            )}
            {status === 'AGUARDANDO_QR' && (
              <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-semibold bg-amber-50 text-amber-700 border border-amber-200">
                <Loader2 className="w-3.5 h-3.5 animate-spin" />
                Aguardando Leitura
              </span>
            )}
            {status === 'DESCONECTADO' && (
              <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-semibold bg-gray-100 text-gray-600">
                Desconectado
              </span>
            )}
          </div>
        </div>
      </CardHeader>

      {errorMsg && (
        <div className="p-3.5 rounded-lg bg-amber-50 border border-amber-200 text-amber-800 text-xs flex items-start gap-2.5">
          <AlertCircle className="w-4 h-4 text-amber-600 shrink-0 mt-0.5" />
          <span>{errorMsg}</span>
        </div>
      )}

      {/* State: CONNECTED */}
      {status === 'CONECTADO' && (
        <div className="p-5 rounded-lg border border-emerald-100 bg-emerald-50/40 space-y-4">
          <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
            <div className="space-y-1">
              <div className="flex items-center gap-2">
                <Smartphone className="w-4 h-4 text-emerald-600" />
                <span className="text-xs font-semibold text-gray-700">Número Pareado:</span>
                <span className="text-sm font-bold text-gray-900 font-mono">
                  {numero ? formatPhone(numero) : 'WhatsApp Ativo'}
                </span>
              </div>
              <p className="text-xs text-gray-500">
                O sistema UnityTrip está habilitado para enviar mensagens automáticas de confirmação de viagens e códigos de validação de embarque.
              </p>
            </div>

            <Button
              variant="outline"
              size="sm"
              onClick={handleDesconectar}
              isLoading={isActionLoading}
              leftIcon={<PowerOff className="w-3.5 h-3.5 text-red-500" />}
              className="text-red-600 hover:bg-red-50 hover:border-red-200 shrink-0"
            >
              Desconectar
            </Button>
          </div>

          <div className="pt-3 border-t border-emerald-100/80 flex items-center gap-2 text-xs text-emerald-700 font-medium">
            <ShieldCheck className="w-4 h-4 text-emerald-600 shrink-0" />
            <span>Notificações operando normalmente com segurança ponta a ponta.</span>
          </div>
        </div>
      )}

      {/* State: WAITING FOR QR CODE */}
      {status === 'AGUARDANDO_QR' && (
        <div className="p-6 rounded-lg border border-gray-200 bg-gray-50 flex flex-col md:flex-row items-center gap-8">
          <div className="p-4 bg-white rounded-xl border border-gray-200 shadow-xs shrink-0 flex flex-col items-center justify-center min-w-[220px] min-h-[220px]">
            {qr ? (
              <img
                src={qr}
                alt="Escaneie o QR Code com o WhatsApp"
                className="w-48 h-48 rounded-md object-contain"
              />
            ) : (
              <div className="flex flex-col items-center justify-center space-y-2 py-8 text-gray-400">
                <Loader2 className="w-8 h-8 animate-spin text-blue-600" />
                <span className="text-xs text-gray-500">Gerando QR Code...</span>
              </div>
            )}
            <span className="text-[11px] text-gray-400 mt-2 flex items-center gap-1">
              <RefreshCw className="w-3 h-3 animate-spin text-blue-500" />
              Atualizando dinamicamente
            </span>
          </div>

          <div className="space-y-4 flex-1 text-left">
            <div>
              <h4 className="text-sm font-semibold text-gray-900">Como conectar o WhatsApp:</h4>
              <ol className="mt-2 space-y-2 text-xs text-gray-600 list-decimal list-inside leading-relaxed">
                <li>Abra o <strong>WhatsApp</strong> no celular da sua instituição ou prefeitura.</li>
                <li>Toque no menu <strong>Configurações (ou ⋮)</strong> e selecione <strong>Aparelhos conectados</strong>.</li>
                <li>Toque em <strong>Conectar um aparelho</strong>.</li>
                <li>Aponte a câmera do celular para este QR Code na tela.</li>
              </ol>
            </div>

            <div className="pt-2 flex items-center gap-3">
              <Button
                variant="outline"
                size="sm"
                onClick={handleDesconectar}
                disabled={isActionLoading}
                leftIcon={<PowerOff className="w-3.5 h-3.5" />}
              >
                Cancelar
              </Button>
            </div>
          </div>
        </div>
      )}

      {/* State: DISCONNECTED */}
      {status === 'DESCONECTADO' && !isLoading && (
        <div className="p-6 rounded-lg border border-gray-200 bg-gray-50 flex flex-col sm:flex-row items-center justify-between gap-4">
          <div className="space-y-1 text-left">
            <h4 className="text-sm font-semibold text-gray-900 flex items-center gap-2">
              <QrCode className="w-4 h-4 text-gray-500" />
              Pareamento do WhatsApp Oficial
            </h4>
            <p className="text-xs text-gray-500 max-w-lg leading-relaxed">
              Conecte o número de WhatsApp da sua organização para que os pacientes recebam automaticamente os horários de saída, orientações médicas e códigos de embarque.
            </p>
          </div>

          <Button
            variant="primary"
            size="sm"
            onClick={handleConectar}
            isLoading={isActionLoading}
            leftIcon={<MessageSquare className="w-4 h-4" />}
            className="shrink-0 bg-emerald-600 hover:bg-emerald-700"
          >
            Conectar WhatsApp
          </Button>
        </div>
      )}
    </Card>
  )
}

