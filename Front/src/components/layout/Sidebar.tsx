import React from 'react'
import { NavLink, useNavigate } from 'react-router-dom'
import {
  LayoutDashboard,
  Users,
  UserCheck,
  Building2,
  Car,
  Compass,
  CalendarCheck,
  LogOut,
  Sparkles,
  DollarSign,
  Route,
  ShieldCheck,
  MessageSquare,
  X,
} from 'lucide-react'
import { useAuth } from '../../contexts/AuthContext'
import { cn } from '../../utils/cn'

export interface SidebarProps {
  isOpen?: boolean
  onClose?: () => void
}

interface NavItem {
  label: string
  to: string
  icon: React.ComponentType<{ className?: string }>
  badge?: string
}

interface NavSection {
  title: string
  items: NavItem[]
}

export const Sidebar: React.FC<SidebarProps> = ({ isOpen, onClose }) => {
  const { user, logout } = useAuth()
  const navigate = useNavigate()

  const handleLogout = () => {
    logout()
    navigate('/login')
  }

  const isSuperAdmin = user?.perfil === 'SUPER_ADMIN'
  const isMotorista = user?.tipo === 'MOTORISTA'

  const staffNavItems: NavSection[] = [
    {
      title: 'Principal',
      items: [
        { label: 'Dashboard', to: '/staff/dashboard', icon: LayoutDashboard },
        { label: 'Pacientes', to: '/staff/pacientes', icon: UserCheck },
        { label: 'Funcionários', to: '/staff/funcionarios', icon: Users },
        ...(!isSuperAdmin
          ? [{ label: 'Minha Empresa', to: '/staff/minha-empresa', icon: Building2 }]
          : []),
      ],
    },
    ...(isSuperAdmin
      ? [
          {
            title: 'Administração',
            items: [
              { label: 'Empresas', to: '/staff/empresas', icon: Building2 },
              { label: 'Motoristas', to: '/staff/motoristas', icon: Car },
              { label: 'Viagens', to: '/staff/viagens', icon: Route },
              { label: 'Catálogos', to: '/staff/catalogos', icon: Compass },
            ],
          },
        ]
      : [
          {
            title: 'Operação',
            items: [
              { label: 'Viagens da Região', to: '/staff/viagens', icon: Route },
            ],
          },
        ]),
    {
      title: 'Mensagem',
      items: [
        { label: 'Atendimentos', to: '/staff/em-breve/atendimentos', icon: MessageSquare },
      ],
    },
    {
      title: 'Conta',
      items: [
        { label: 'Perfil', to: '/staff/perfil', icon: ShieldCheck },
      ],
    },
  ]

  const motoristaNavItems: NavSection[] = [
    {
      title: 'Operacional',
      items: [
        { label: 'Dashboard', to: '/motorista/dashboard', icon: LayoutDashboard },
        { label: 'Minhas Viagens', to: '/motorista/viagens', icon: Route },
        { label: 'Ganhos', to: '/motorista/ganhos', icon: DollarSign },
      ],
    },
    {
      title: 'Conta',
      items: [
        { label: 'Perfil & Veículo', to: '/motorista/perfil', icon: ShieldCheck },
      ],
    },
  ]

  const navSections = isMotorista ? motoristaNavItems : staffNavItems

  const content = (
    <div className="h-full flex flex-col bg-white border-r border-gray-100 select-none">
      {/* Brand */}
      <div className="px-5 py-4 flex items-center justify-between border-b border-gray-100">
        <div className="flex items-center gap-2">
          <span className="text-blue-600 font-bold text-lg">●</span>
          <span className="text-gray-900 font-semibold text-sm tracking-tight">UnityTrip</span>
        </div>
        {onClose && (
          <button
            onClick={onClose}
            className="lg:hidden p-1 rounded text-gray-400 hover:text-gray-700 hover:bg-gray-100 transition-colors"
          >
            <X className="w-4 h-4" />
          </button>
        )}
      </div>

      {/* Nav */}
      <div className="flex-1 overflow-y-auto py-4 px-3 space-y-5">
        {navSections.map((section, idx) => (
          <div key={idx}>
            <p className="px-2 mb-1 text-[10px] font-semibold text-gray-400 uppercase tracking-widest">
              {section.title}
            </p>
            <div className="space-y-0.5">
              {section.items.map((item) => {
                const Icon = item.icon
                return (
                  <NavLink
                    key={item.to}
                    to={item.to}
                    onClick={onClose}
                    className={({ isActive }) =>
                      cn(
                        'flex items-center justify-between px-2.5 py-2 rounded-md text-xs font-medium transition-colors group',
                        isActive
                          ? 'bg-blue-50 text-blue-700'
                          : 'text-gray-600 hover:text-gray-900 hover:bg-gray-50'
                      )
                    }
                  >
                    <div className="flex items-center gap-2.5">
                      <Icon className="w-3.5 h-3.5 shrink-0" />
                      <span>{item.label}</span>
                    </div>
                    {item.badge && (
                      <span className="text-[9px] font-semibold px-1.5 py-0.5 rounded bg-gray-100 text-gray-400">
                        {item.badge}
                      </span>
                    )}
                  </NavLink>
                )
              })}
            </div>
          </div>
        ))}
      </div>

      {/* User Footer */}
      <div className="border-t border-gray-100 px-3 py-3 space-y-1">
        <div className="flex items-center gap-2.5 px-2 py-1.5">
          <div className="w-7 h-7 rounded-full bg-blue-100 text-blue-700 flex items-center justify-center font-semibold text-xs shrink-0">
            {user?.nome ? user.nome.charAt(0).toUpperCase() : 'U'}
          </div>
          <div className="overflow-hidden flex-1">
            <p className="text-xs font-semibold text-gray-900 truncate">{user?.nome || 'Usuário'}</p>
            <p className="text-[10px] text-gray-400 truncate">
              {isMotorista ? 'Motorista' : user?.perfil || 'Staff'}
            </p>
          </div>
        </div>
        <button
          onClick={handleLogout}
          className="w-full flex items-center gap-2 px-2.5 py-2 text-xs font-medium text-gray-500 hover:text-red-600 hover:bg-red-50 rounded-md transition-colors"
        >
          <LogOut className="w-3.5 h-3.5" />
          <span>Sair</span>
        </button>
      </div>
    </div>
  )

  return (
    <>
      {/* Desktop Fixed Sidebar */}
      <aside className="hidden lg:block w-56 shrink-0 h-screen sticky top-0 z-30">
        {content}
      </aside>

      {/* Mobile Drawer */}
      {isOpen && (
        <div className="fixed inset-0 z-50 lg:hidden flex">
          <div
            className="fixed inset-0 bg-gray-900/40 backdrop-blur-sm"
            onClick={onClose}
          />
          <aside className="relative w-64 max-w-[80vw] h-full shadow-xl z-10">
            {content}
          </aside>
        </div>
      )}
    </>
  )
}
