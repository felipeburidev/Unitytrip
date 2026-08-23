import React from 'react'
import { cn } from '../../utils/cn'

export interface QuickStatsCardProps {
  title: string
  value: string | number
  icon: React.ReactNode
  description?: string
  trend?: string
  variant?: 'blue' | 'emerald' | 'amber' | 'purple' | 'slate'
  onClick?: () => void
}

export const QuickStatsCard: React.FC<QuickStatsCardProps> = ({
  title,
  value,
  description,
  trend,
  variant = 'blue',
  onClick,
}) => {
  const accentColors = {
    blue: 'text-blue-600',
    emerald: 'text-emerald-600',
    amber: 'text-amber-500',
    purple: 'text-purple-600',
    slate: 'text-gray-500',
  }

  return (
    <div
      onClick={onClick}
      className={cn(
        'bg-white border border-gray-200 rounded-lg p-5 space-y-1',
        onClick && 'cursor-pointer hover:border-gray-300 hover:shadow-sm transition-all'
      )}
    >
      <p className="text-xs font-medium text-gray-500">{title}</p>
      <p className={cn('text-3xl font-bold tracking-tight', accentColors[variant])}>{value}</p>
      {description && <p className="text-xs text-gray-400">{description}</p>}
      {trend && <p className="text-xs font-medium text-emerald-600">{trend}</p>}
    </div>
  )
}
