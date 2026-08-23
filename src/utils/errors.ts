import axios, { AxiosError } from 'axios'

export interface ApiErrorResponse {
  timestamp?: string
  status?: number
  error?: string
  message?: string
  path?: string
  errors?: Record<string, string> | string[]
}

export function getErrorMessage(error: unknown, fallbackMessage = 'Ocorreu um erro inesperado.'): string {
  if (!error) return fallbackMessage

  if (axios.isAxiosError(error)) {
    const axiosError = error as AxiosError<ApiErrorResponse>
    const data = axiosError.response?.data
    const status = axiosError.response?.status

    // If server provided a specific message
    if (data?.message && typeof data.message === 'string' && data.message.trim() !== '') {
      return data.message
    }

    if (status === 400) {
      return 'Dados inválidos. Verifique os campos preenchidos e tente novamente.'
    }
    if (status === 401) {
      return 'Credenciais inválidas ou sessão expirada. Por favor, faça login novamente.'
    }
    if (status === 403) {
      return 'Você não possui permissão para realizar esta ação ou seu cadastro ainda não foi aprovado.'
    }
    if (status === 404) {
      return 'Registro não encontrado.'
    }
    if (status === 409) {
      return 'Conflito de dados. Este registro (CPF, E-mail, CNPJ ou Placa) já existe no sistema.'
    }
    if (status && status >= 500) {
      return 'O servidor encontrou uma instabilidade. Tente novamente mais tarde.'
    }

    if (axiosError.code === 'ERR_NETWORK') {
      return 'Não foi possível conectar ao servidor. Verifique sua conexão com a rede.'
    }
  }

  if (error instanceof Error && error.message) {
    return error.message
  }

  return fallbackMessage
}

