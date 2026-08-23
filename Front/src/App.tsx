import React from 'react'
import { BrowserRouter } from 'react-router-dom'
import { AuthProvider } from './contexts/AuthContext'
import { AppRoutes } from './routes/AppRoutes'
import { Toaster } from 'sonner'

export function App() {
  return (
    <BrowserRouter>
      <AuthProvider>
        <AppRoutes />
        <Toaster
          position="top-right"
          richColors
          closeButton
          toastOptions={{
            duration: 4000,
            className: 'text-xs font-medium rounded-xl shadow-lg border',
          }}
        />
      </AuthProvider>
    </BrowserRouter>
  )
}

export default App
