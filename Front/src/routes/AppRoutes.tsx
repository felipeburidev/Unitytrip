import React from 'react'
import { Routes, Route, Navigate } from 'react-router-dom'
import { AuthLayout } from '../layouts/AuthLayout'
import { StaffLayout } from '../layouts/StaffLayout'
import { MotoristaLayout } from '../layouts/MotoristaLayout'

import { ProtectedRoute } from './ProtectedRoute'
import { RoleRoute } from './RoleRoute'

// Public Pages
import { LandingPage } from '../pages/public/LandingPage'
import { LoginPage } from '../pages/public/LoginPage'
import { CadastroEmpresaPage } from '../pages/public/CadastroEmpresaPage'
import { CadastroMotoristaPage } from '../pages/public/CadastroMotoristaPage'
import { CadastroPacientePage } from '../pages/public/CadastroPacientePage'

// Staff Pages
import { StaffDashboardPage } from '../pages/staff/StaffDashboardPage'
import { PacientesListPage } from '../pages/staff/PacientesListPage'
import { UsuariosListPage } from '../pages/staff/UsuariosListPage'
import { MinhaEmpresaPage } from '../pages/staff/MinhaEmpresaPage'
import { EmpresasAdminPage } from '../pages/staff/EmpresasAdminPage'
import { MotoristasAdminPage } from '../pages/staff/MotoristasAdminPage'
import { CatalogosAdminPage } from '../pages/staff/CatalogosAdminPage'
import { ViagensAdminPage } from '../pages/staff/ViagensAdminPage'
import { StaffProfilePage } from '../pages/staff/StaffProfilePage'
import { AtendimentosWhatsappPage } from '../pages/staff/AtendimentosWhatsappPage'

// Motorista Pages
import { MotoristaDashboardPage } from '../pages/motorista/MotoristaDashboardPage'
import { MotoristaViagemDetailsPage } from '../pages/motorista/MotoristaViagemDetailsPage'
import { MotoristaGanhosPage } from '../pages/motorista/MotoristaGanhosPage'
import { MotoristaProfilePage } from '../pages/motorista/MotoristaProfilePage'

// Placeholder & Error Pages
import { EmBrevePage } from '../pages/placeholders/EmBrevePage'
import { NotFoundPage } from '../pages/errors/NotFoundPage'
import { ForbiddenPage } from '../pages/errors/ForbiddenPage'

export const AppRoutes: React.FC = () => {
  return (
    <Routes>
      {/* Public & Auth Layout */}
      <Route element={<AuthLayout />}>
        <Route path="/" element={<LandingPage />} />
        <Route path="/login" element={<LoginPage />} />
        <Route path="/cadastro/empresa" element={<CadastroEmpresaPage />} />
        <Route path="/cadastro/motorista" element={<CadastroMotoristaPage />} />
        <Route path="/cadastro/paciente" element={<CadastroPacientePage />} />
      </Route>

      {/* Staff Layout */}
      <Route
        path="/staff"
        element={
          <ProtectedRoute>
            <RoleRoute allowedTypes={['USUARIO']}>
              <StaffLayout />
            </RoleRoute>
          </ProtectedRoute>
        }
      >
        <Route index element={<Navigate to="/staff/dashboard" replace />} />
        <Route path="dashboard" element={<StaffDashboardPage />} />
        <Route path="pacientes" element={<PacientesListPage />} />
        <Route path="funcionarios" element={<UsuariosListPage />} />
        <Route path="usuarios" element={<Navigate to="/staff/funcionarios" replace />} />
        <Route path="minha-empresa" element={<MinhaEmpresaPage />} />
        <Route
          path="empresas"
          element={
            <RoleRoute allowedRoles={['SUPER_ADMIN']}>
              <EmpresasAdminPage />
            </RoleRoute>
          }
        />
        <Route
          path="motoristas"
          element={
            <RoleRoute allowedRoles={['SUPER_ADMIN']}>
              <MotoristasAdminPage />
            </RoleRoute>
          }
        />
        <Route
          path="catalogos"
          element={
            <RoleRoute allowedRoles={['SUPER_ADMIN']}>
              <CatalogosAdminPage />
            </RoleRoute>
          }
        />
        <Route path="viagens" element={<ViagensAdminPage />} />
        <Route path="perfil" element={<StaffProfilePage />} />

        {/* Atendimentos & WhatsApp Notification Channel */}
        <Route path="em-breve/atendimentos" element={<AtendimentosWhatsappPage />} />
        <Route path="atendimentos" element={<Navigate to="/staff/em-breve/atendimentos" replace />} />
      </Route>

      {/* Motorista Layout */}
      <Route
        path="/motorista"
        element={
          <ProtectedRoute>
            <RoleRoute allowedTypes={['MOTORISTA']}>
              <MotoristaLayout />
            </RoleRoute>
          </ProtectedRoute>
        }
      >
        <Route index element={<Navigate to="/motorista/dashboard" replace />} />
        <Route path="dashboard" element={<MotoristaDashboardPage />} />
        <Route path="viagens" element={<MotoristaDashboardPage />} />
        <Route path="viagens/:id" element={<MotoristaViagemDetailsPage />} />
        <Route path="ganhos" element={<MotoristaGanhosPage />} />
        <Route path="perfil" element={<MotoristaProfilePage />} />
      </Route>

      {/* Error Routes */}
      <Route path="/403" element={<ForbiddenPage />} />
      <Route path="/404" element={<NotFoundPage />} />
      <Route path="*" element={<NotFoundPage />} />
    </Routes>
  )
}

