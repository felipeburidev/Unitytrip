import React from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { Button } from '../../components/ui/Button'
import { ArrowLeft, Home, FileQuestion } from 'lucide-react'

export const NotFoundPage: React.FC = () => {
  const navigate = useNavigate()

  return (
    <div className="min-h-screen bg-gray-50 text-gray-900 flex items-center justify-center p-6 text-center">
      <div className="max-w-md w-full bg-white border border-gray-200 rounded-lg p-8 space-y-6 shadow-sm">
        <div className="w-12 h-12 rounded-full bg-blue-50 text-blue-600 mx-auto flex items-center justify-center">
          <FileQuestion className="w-6 h-6" />
        </div>
        <div className="space-y-2">
          <span className="text-xs font-semibold px-2.5 py-0.5 rounded-full bg-blue-50 text-blue-700">
            Erro 404
          </span>
          <h1 className="text-xl font-bold text-gray-900">Página Não Encontrada</h1>
          <p className="text-xs md:text-sm text-gray-500">
            O endereço que você tentou acessar não existe ou foi movido.
          </p>
        </div>
        <div className="flex items-center justify-center gap-3 pt-2">
          <Button variant="outline" size="sm" onClick={() => navigate(-1)} leftIcon={<ArrowLeft className="w-4 h-4" />}>
            Voltar
          </Button>
          <Link to="/">
            <Button variant="primary" size="sm" leftIcon={<Home className="w-4 h-4" />}>
              Início
            </Button>
          </Link>
        </div>
      </div>
    </div>
  )
}
