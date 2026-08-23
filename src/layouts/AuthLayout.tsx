import React from 'react'
import { Outlet, Link } from 'react-router-dom'

export const AuthLayout: React.FC = () => {
  return (
    <div className="min-h-screen bg-white flex flex-col">
      {/* Minimal Top Header */}
      <header className="w-full border-b border-gray-100">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 py-4 flex items-center justify-between">
          <Link to="/" className="flex items-center gap-2">
            <span className="text-blue-600 font-bold text-xl">●</span>
            <span className="text-gray-900 font-semibold text-base tracking-tight">UnityTrip</span>
          </Link>

          <div className="flex items-center gap-2">
            <Link
              to="/login"
              className="inline-flex text-sm font-semibold px-4 py-1.5 rounded-md bg-blue-600 hover:bg-blue-700 text-white transition-colors"
            >
              Entrar
            </Link>
          </div>
        </div>
      </header>

      {/* Main Content */}
      <main className="flex-1 flex items-center justify-center p-4 sm:p-8">
        <Outlet />
      </main>

      {/* Footer */}
      <footer className="border-t border-gray-100 py-5">
        <div className="max-w-6xl mx-auto px-4 flex flex-col sm:flex-row items-center justify-between gap-3 text-xs text-gray-400">
          <p>© {new Date().getFullYear()} UnityTrip — Gestão de Transporte em Saúde.</p>
          <div className="flex items-center gap-4">
            <Link to="/cadastro/empresa" className="hover:text-gray-700 transition-colors">
              Prefeituras & Clínicas
            </Link>
            <Link to="/cadastro/motorista" className="hover:text-gray-700 transition-colors">
              Motoristas Parceiros
            </Link>
            <Link to="/cadastro/paciente" className="hover:text-gray-700 transition-colors">
              Pacientes (TFD)
            </Link>
          </div>
        </div>
      </footer>
    </div>
  )
}
