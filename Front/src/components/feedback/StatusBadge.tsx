import React from 'react'
import { Badge } from '../ui/Badge'

export interface StatusBadgeProps {
  status?: string | null
  className?: string
  size?: 'sm' | 'md'
}

export const StatusBadge: React.FC<StatusBadgeProps> = ({ status, className, size = 'md' }) => {
  // If no status is provided or empty, default to PENDENTE
  const rawStatus = status && status.trim() ? status : 'PENDENTE'
  const normalized = rawStatus.toUpperCase().trim()

  switch (normalized) {
    case 'PENDENTE_APROVACAO':
    case 'PENDENTE':
    case 'AGUARDANDO':
    case 'EM_ANALISE':
      return (
        <Badge variant="warning" dot size={size} className={className}>
          Pendente
        </Badge>
      )

    case 'APROVADO':
    case 'APROVADA':
    case 'ATIVO':
    case 'ATIVA':
    case 'DEFERIDO':
      return (
        <Badge variant="success" dot size={size} className={className}>
          Aprovado
        </Badge>
      )

    case 'REJEITADO':
    case 'REJEITADA':
    case 'INDEFERIDO':
    case 'RECUSADO':
      return (
        <Badge variant="destructive" dot size={size} className={className}>
          Rejeitado
        </Badge>
      )

    case 'SUSPENSO':
    case 'SUSPENSA':
    case 'BLOQUEADO':
    case 'BLOQUEADA':
      return (
        <Badge variant="destructive" dot size={size} className={className}>
          Bloqueado
        </Badge>
      )

    case 'PROGRAMADA':
    case 'AGENDADA':
      return (
        <Badge variant="info" dot size={size} className={className}>
          Programada
        </Badge>
      )

    case 'EM_ANDAMENTO':
    case 'EM_VIAGEM':
      return (
        <Badge variant="purple" dot size={size} className={className}>
          Em Andamento
        </Badge>
      )

    case 'CONCLUIDA':
    case 'FINALIZADA':
      return (
        <Badge variant="success" dot size={size} className={className}>
          Concluída
        </Badge>
      )

    case 'CANCELADA':
      return (
        <Badge variant="destructive" dot size={size} className={className}>
          Cancelada
        </Badge>
      )

    case 'ALOCADO':
      return (
        <Badge variant="info" dot size={size} className={className}>
          Alocado
        </Badge>
      )

    case 'EMBARCADO':
      return (
        <Badge variant="success" dot size={size} className={className}>
          Embarcado
        </Badge>
      )

    case 'FALTOU':
    case 'NAO_COMPARECEU':
      return (
        <Badge variant="destructive" dot size={size} className={className}>
          Faltou
        </Badge>
      )

    default:
      return (
        <Badge variant="warning" dot size={size} className={className}>
          Pendente
        </Badge>
      )
  }
}
