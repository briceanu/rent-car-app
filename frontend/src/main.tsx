import React from 'react'
import ReactDOM from 'react-dom/client'
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import App from './App.tsx'
import './index.css'

const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      staleTime: 1000 * 60 * 5,
      retry: 1,
      refetchOnWindowFocus: false,
    },
  },
})

async function refreshAccessToken(): Promise<void> {
  const refreshToken = localStorage.getItem('refresh_token')
  if (!refreshToken) return

  try {
    const res = await fetch(
      `${import.meta.env.VITE_API_BASE_URL || 'http://localhost:8000/api'}/v1/user/new-access-token`,
      { method: 'POST', headers: { token: refreshToken } }
    )
    if (!res.ok) {
      localStorage.removeItem('access_token')
      localStorage.removeItem('refresh_token')
      return
    }
    const data = await res.json()
    localStorage.setItem('access_token', data.access_token)
  } catch {
    // network error — render anyway with whatever token exists
  }
}

refreshAccessToken().then(() => {
  ReactDOM.createRoot(document.getElementById('root')!).render(
    <React.StrictMode>
      <QueryClientProvider client={queryClient}>
        <App />
      </QueryClientProvider>
    </React.StrictMode>,
  )
})
