import React from 'react'
import { cn } from '../../utils/cn'

export interface BadgeProps extends React.HTMLAttributes<HTMLSpanElement> {
  variant?: 'default' | 'success' | 'warning' | 'destructive' | 'outline' | 'info' | 'purple'
  size?: 'sm' | 'md'
  dot?: boolean
}

export const Badge: React.FC<BadgeProps> = ({
  className,
  variant = 'default',
  size = 'md',
  dot = false,
  children,
  ...props
}) => {
  const variants = {
    default: 'bg-gray-100 text-gray-600',
    info: 'bg-blue-50 text-blue-700',
    success: 'bg-emerald-50 text-emerald-700',
    warning: 'bg-amber-50 text-amber-700',
    destructive: 'bg-red-50 text-red-600',
    purple: 'bg-violet-50 text-violet-700',
    outline: 'bg-white text-gray-600 border border-gray-200',
  }

  const dotColors = {
    default: 'bg-gray-400',
    info: 'bg-blue-500',
    success: 'bg-emerald-500',
    warning: 'bg-amber-500',
    destructive: 'bg-red-500',
    purple: 'bg-violet-500',
    outline: 'bg-gray-400',
  }

  const sizes = {
    sm: 'text-[10px] px-1.5 py-0.5 font-medium gap-1',
    md: 'text-[11px] px-2 py-0.5 font-medium gap-1.5',
  }

  return (
    <span
      className={cn(
        'inline-flex items-center rounded-full',
        variants[variant],
        sizes[size],
        className
      )}
      {...props}
    >
      {dot && <span className={cn('w-1.5 h-1.5 rounded-full shrink-0', dotColors[variant])} />}
      {children}
    </span>
  )
}
