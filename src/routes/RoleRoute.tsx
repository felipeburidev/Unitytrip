import React from 'react'
import { Navigate } from 'react-router-dom'
import { useAuth } from '../contexts/AuthContext'
import type { UserType, UserRole } from '../types/auth'
import { LoadingSpinner } from '../components/feedback/LoadingSpinner'

export interface RoleRouteProps {
  children: React.ReactElement
  allowedTypes?: UserType[]
  allowedRoles?: UserRole[]
}

export const RoleRoute: React.FC<RoleRouteProps> = ({
  children,
  allowedTypes,
  allowedRoles,
}) => {
  const { user, isAuthenticated, isLoading } = useAuth()

  if (isLoading) {
    return <LoadingSpinner message="Verificando permissões..." fullScreen />
  }

  if (!isAuthenticated || !user) {
    return <Navigate to="/login" replace />
  }

  if (allowedTypes && !allowedTypes.includes(user.tipo)) {
    // If a motorista tries to access staff route, redirect to motorista dashboard, or vice versa
    if (user.tipo === 'MOTORISTA') {
      return <Navigate to="/motorista/dashboard" replace />
    }
    return <Navigate to="/staff/dashboard" replace />
  }

  if (allowedRoles && user.perfil && !allowedRoles.includes(user.perfil)) {
    return <Navigate to="/403" replace />
  }

  return children
}

