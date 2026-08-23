import axios, { AxiosError, type InternalAxiosRequestConfig } from 'axios'
import { getErrorMessage } from '../utils/errors'

export const API_BASE_URL = import.meta.env.VITE_API_URL || 'http://172.31.6.52:8080'

export const api = axios.create({
  baseURL: API_BASE_URL,
  headers: {
    'Content-Type': 'application/json',
  },
  timeout: 15000,
})

// Request interceptor: add JWT Bearer token
api.interceptors.request.use(
  (config: InternalAxiosRequestConfig) => {
    const token = localStorage.getItem('@unitytrip:token')
    if (token && config.headers) {
      config.headers.Authorization = `Bearer ${token}`
    }
    return config
  },
  (error) => Promise.reject(error)
)

// Response interceptor: unified handling for 401 & error propagation
api.interceptors.response.use(
  (response) => response,
  (error: AxiosError) => {
    const isAuthEndpoint = error.config?.url?.includes('/auth/login')

    if (error.response?.status === 401 && !isAuthEndpoint) {
      localStorage.removeItem('@unitytrip:token')
      localStorage.removeItem('@unitytrip:user')
      window.dispatchEvent(new CustomEvent('unitytrip:unauthorized'))
    }

    return Promise.reject(error)
  }
)

export async function pingApi(): Promise<{ status: string; servico: string; timestamp: string }> {
  const { data } = await api.get('/ping')
  return data
}
