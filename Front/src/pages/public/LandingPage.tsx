import React from 'react'
import { Link } from 'react-router-dom'
import { ArrowRight, CheckCircle } from 'lucide-react'

export const LandingPage: React.FC = () => {
  return (
    <div className="w-full max-w-5xl mx-auto">
      {/* Hero */}
      <div className="py-16 sm:py-24 grid grid-cols-1 lg:grid-cols-2 gap-12 items-center">
        <div className="space-y-6">
          <div className="inline-flex items-center gap-2 text-xs font-medium text-blue-600 bg-blue-50 border border-blue-100 px-3 py-1 rounded-full">
            <span className="w-1.5 h-1.5 rounded-full bg-blue-500 animate-pulse" />
            Plataforma para Saúde Pública
          </div>

          <h1 className="text-4xl sm:text-5xl font-bold text-gray-900 leading-tight">
            Transporte de saúde
            <br />
            <span className="text-blue-600">sem complicação.</span>
          </h1>

          <p className="text-base text-gray-500 leading-relaxed max-w-md">
            UnityTrip conecta prefeituras, secretarias de saúde e motoristas parceiros
            para garantir que pacientes de hemodiálise, oncologia e reabilitação
            cheguem ao tratamento com pontualidade.
          </p>

          <div className="flex flex-col sm:flex-row gap-3 pt-2">
            <Link
              to="/login"
              className="inline-flex items-center justify-center gap-2 px-5 py-2.5 rounded-lg bg-blue-600 hover:bg-blue-700 text-white text-sm font-semibold transition-colors"
            >
              Acessar plataforma
              <ArrowRight className="w-4 h-4" />
            </Link>
            <Link
              to="/cadastro/paciente"
              className="inline-flex items-center justify-center gap-2 px-5 py-2.5 rounded-lg border border-gray-200 bg-white hover:bg-gray-50 text-gray-700 text-sm font-medium transition-colors"
            >
              Solicitar transporte
            </Link>
          </div>
        </div>

        {/* Right side: feature list */}
        <div className="space-y-3">
          {[
            {
              title: 'Para Prefeituras & Clínicas',
              desc: 'Gerencie solicitações, aprove pacientes e controle toda a frota de saúde municipal.',
              href: '/cadastro/empresa',
              label: 'Cadastrar organização',
            },
            {
              title: 'Para Motoristas Parceiros',
              desc: 'Receba viagens regulares, valide embarques e acompanhe repasses por passageiro.',
              href: '/cadastro/motorista',
              label: 'Quero ser motorista',
            },
            {
              title: 'Para Pacientes & Cidadãos',
              desc: 'Solicite transporte informando necessidades como cadeira de rodas, maca ou acompanhante.',
              href: '/cadastro/paciente',
              label: 'Cadastrar paciente',
            },
          ].map((item) => (
            <div
              key={item.href}
              className="flex items-start gap-4 p-5 rounded-lg border border-gray-100 bg-white hover:border-blue-100 hover:bg-blue-50/30 transition-all group"
            >
              <CheckCircle className="w-4 h-4 text-blue-500 mt-0.5 shrink-0" />
              <div className="flex-1 min-w-0">
                <p className="text-sm font-semibold text-gray-900">{item.title}</p>
                <p className="text-xs text-gray-500 mt-0.5 leading-relaxed">{item.desc}</p>
              </div>
              <Link
                to={item.href}
                className="text-xs font-medium text-blue-600 hover:text-blue-800 whitespace-nowrap flex items-center gap-1 opacity-0 group-hover:opacity-100 transition-opacity"
              >
                {item.label}
                <ArrowRight className="w-3 h-3" />
              </Link>
            </div>
          ))}
        </div>
      </div>

      {/* Bottom banner */}
      <div className="border-t border-gray-100 py-10 flex flex-col sm:flex-row items-center justify-between gap-4">
        <div>
          <p className="text-sm font-semibold text-gray-700">Multi-tenant & conformidade LGPD</p>
          <p className="text-xs text-gray-400 mt-0.5">
            Isolamento de dados por prefeitura. Proteção de dados sensíveis de saúde.
          </p>
        </div>
        <Link
          to="/login"
          className="inline-flex items-center gap-2 text-sm font-semibold text-blue-600 hover:text-blue-800 transition-colors"
        >
          Acessar o sistema
          <ArrowRight className="w-4 h-4" />
        </Link>
      </div>
    </div>
  )
}
