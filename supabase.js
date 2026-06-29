import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom'
import { AuthProvider, useAuth } from './hooks/useAuth'
import Layout from './components/Layout'
import LoginPage from './pages/LoginPage'
import DashboardPage from './pages/DashboardPage'
import DossiersPage from './pages/DossiersPage'
import VoletsPage from './pages/VoletsPage'
import DebitPage from './pages/DebitPage'
import StockPage from './pages/StockPage'
import ImportPage from './pages/ImportPage'
import ParamsPage from './pages/ParamsPage'

function ProtectedRoute({ children, adminOnly = false }) {
  const { user, profile, loading, isAdmin } = useAuth()
  if (loading) return <div style={{ minHeight: '100vh', display: 'flex', alignItems: 'center', justifyContent: 'center', color: '#888780' }}>Chargement…</div>
  if (!user) return <Navigate to="/login" replace />
  if (adminOnly && !isAdmin) return <Navigate to="/" replace />
  return children
}

function AppRoutes() {
  const { user, loading } = useAuth()
  if (loading) return null
  return (
    <Routes>
      <Route path="/login" element={!user ? <LoginPage /> : <Navigate to="/" replace />} />
      <Route path="/" element={<ProtectedRoute><Layout><DashboardPage /></Layout></ProtectedRoute>} />
      <Route path="/dossiers" element={<ProtectedRoute><Layout><DossiersPage /></Layout></ProtectedRoute>} />
      <Route path="/volets" element={<ProtectedRoute adminOnly><Layout><VoletsPage /></Layout></ProtectedRoute>} />
      <Route path="/debit" element={<ProtectedRoute><Layout><DebitPage /></Layout></ProtectedRoute>} />
      <Route path="/stock" element={<ProtectedRoute><Layout><StockPage /></Layout></ProtectedRoute>} />
      <Route path="/import" element={<ProtectedRoute adminOnly><Layout><ImportPage /></Layout></ProtectedRoute>} />
      <Route path="/params" element={<ProtectedRoute adminOnly><Layout><ParamsPage /></Layout></ProtectedRoute>} />
      <Route path="*" element={<Navigate to="/" replace />} />
    </Routes>
  )
}

export default function App() {
  return (
    <BrowserRouter>
      <AuthProvider>
        <AppRoutes />
      </AuthProvider>
    </BrowserRouter>
  )
}
