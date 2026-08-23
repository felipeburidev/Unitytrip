import React, { useState, useEffect } from 'react'
import { Menu, Building2, Shield, Car } from 'lucide-react'
import { useAuth } from '../../contexts/AuthContext'
import { pingApi } from '../../api/client'

export interface NavbarProps {
  onOpenMobileMenu: () => void
}

export const Navbar: React.FC<NavbarProps> = ({ onOpenMobileMenu }) => {
  const { user } = useAuth()
  const [apiOnline, setApiOnline] = useState<boolean | null>(null)

  useEffect(() => {
    let isMounted = true
    const check = () => {
      pingApi()
        .then(() => { if (isMounted) setApiOnline(true) })
        .catch(() => { if (isMounted) setApiOnline(false) })
    }
    check()
    const interval = setInterval(check, 60000)
    return () => { isMounted = false; clearInterval(interval) }
  }, [])

  const isMotorista = user?.tipo === 'MOTORISTA'

  return (
    <header className="sticky top-0 z-20 w-full bg-white border-b border-gray-100 px-4 md:px-6 py-3 flex items-center justify-between">
      {/* Left */}
      <div className="flex items-center gap-3">
        <button
          onClick={onOpenMobileMenu}
          className="lg:hidden p-1.5 rounded text-gray-400 hover:text-gray-700 hover:bg-gray-100 transition-colors"
          aria-label="Abrir menu"
        >
          <Menu className="w-5 h-5" />
        </button>

        <div className="hidden sm:flex items-center gap-1.5 text-xs text-gray-500">
          {isMotorista ? (
            <>
              <Car className="w-3.5 h-3.5 text-gray-400" />
              <span className="font-medium text-gray-700">Painel do Motorista</span>
            </>
          ) : user?.empresaId ? (
            <>
              <Building2 className="w-3.5 h-3.5 text-gray-400" />
              <span className="text-gray-400">Empresa</span>
              <span className="font-semibold text-gray-700">#{user.empresaId}</span>
            </>
          ) : (
            <>
              <Shield className="w-3.5 h-3.5 text-gray-400" />
              <span className="font-medium text-gray-700">Administração da Plataforma</span>
            </>
          )}
        </div>
      </div>

      {/* Right */}
      <div className="flex items-center gap-4">
        {/* API status dot */}
        <div
          title={apiOnline ? 'Backend conectado' : 'Verificando conexão...'}
          className="flex items-center gap-1.5 text-xs text-gray-400"
        >
          <span
            className={`w-1.5 h-1.5 rounded-full ${
              apiOnline === true ? 'bg-emerald-500' : apiOnline === false ? 'bg-red-400' : 'bg-amber-400'
            }`}
          />
          <span className="hidden md:inline">
            {apiOnline === true ? 'API online' : apiOnline === false ? 'API offline' : 'Verificando'}
          </span>
        </div>

        {/* User */}
        <div className="flex items-center gap-2 pl-4 border-l border-gray-100">
          <div className="w-7 h-7 rounded-full bg-blue-100 text-blue-700 flex items-center justify-center font-semibold text-xs">
            {user?.nome ? user.nome.charAt(0).toUpperCase() : 'U'}
          </div>
          <div className="hidden sm:block text-left">
            <p className="text-xs font-semibold text-gray-900 leading-tight">{user?.nome}</p>
            <p className="text-[10px] text-gray-400">
              {isMotorista ? 'Motorista' : user?.perfil || 'Staff'}
            </p>
          </div>
        </div>
      </div>
    </header>
  )
}
