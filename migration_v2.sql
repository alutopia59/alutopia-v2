import { useState } from 'react'
import { useAuth } from '../hooks/useAuth'
import { Button, Input, Alert, Spinner } from '../components/UI'

export default function LoginPage() {
  const { signIn } = useAuth()
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [error, setError] = useState('')
  const [loading, setLoading] = useState(false)

  async function handleSubmit(e) {
    e.preventDefault()
    setError('')
    setLoading(true)
    try {
      await signIn(email, password)
    } catch (err) {
      setError('Email ou mot de passe incorrect.')
    } finally {
      setLoading(false)
    }
  }

  return (
    <div style={{
      minHeight: '100vh', display: 'flex', alignItems: 'center', justifyContent: 'center',
      background: 'linear-gradient(135deg, #f5f5f3 0%, #e8e6e0 100%)', padding: '20px',
    }}>
      <div style={{
        background: '#fff', borderRadius: '16px', padding: '40px', width: '100%', maxWidth: '400px',
        border: '1px solid #e5e3dc', boxShadow: '0 4px 24px rgba(0,0,0,.06)',
      }}>
        {/* Logo */}
        <div style={{ textAlign: 'center', marginBottom: '32px' }}>
          <div style={{
            width: '56px', height: '56px', background: '#2a78d6', borderRadius: '14px',
            display: 'flex', alignItems: 'center', justifyContent: 'center',
            margin: '0 auto 12px', fontSize: '24px',
          }}>🪟</div>
          <h1 style={{ fontSize: '22px', fontWeight: 700, color: '#1a1a18', margin: 0 }}>Alu'Topia</h1>
          <p style={{ fontSize: '13px', color: '#888780', marginTop: '4px' }}>Gestion de fabrication</p>
        </div>

        {error && (
          <Alert variant="crit">
            <span>⚠️ {error}</span>
          </Alert>
        )}

        <form onSubmit={handleSubmit} style={{ display: 'flex', flexDirection: 'column', gap: '14px' }}>
          <Input
            label="Adresse email"
            id="email"
            type="email"
            value={email}
            onChange={e => setEmail(e.target.value)}
            placeholder="prenom@alutopia.fr"
            required
          />
          <Input
            label="Mot de passe"
            id="password"
            type="password"
            value={password}
            onChange={e => setPassword(e.target.value)}
            placeholder="••••••••"
            required
          />
          <Button type="submit" variant="primary" disabled={loading} style={{ width: '100%', justifyContent: 'center', marginTop: '8px' }}>
            {loading ? <Spinner /> : 'Se connecter'}
          </Button>
        </form>

        <p style={{ fontSize: '12px', color: '#888780', textAlign: 'center', marginTop: '20px' }}>
          Accès réservé à l'équipe Alu'Topia.<br />
          Contactez l'administrateur pour créer un compte.
        </p>
      </div>
    </div>
  )
}
