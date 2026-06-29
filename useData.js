import { useState } from 'react'
import { Link, useLocation } from 'react-router-dom'
import { useAuth } from '../hooks/useAuth'
import { Button } from './UI'

const NAV_ITEMS = [
  { path: '/',        label: 'Tableau de bord', icon: '📊', adminOnly: false },
  { path: '/volets',  label: 'Saisie volets',   icon: '🪟', adminOnly: true  },
  { path: '/debit',   label: 'Débit optimisé',  icon: '✂️',  adminOnly: false },
  { path: '/stock',   label: 'Stock',            icon: '📦', adminOnly: false },
  { path: '/import',  label: 'Import BL / IA',  icon: '🤖', adminOnly: true  },
  { path: '/params',  label: 'Paramètres',       icon: '⚙️',  adminOnly: true  },
]

export default function Layout({ children }) {
  const { profile, signOut, isAdmin } = useAuth()
  const location = useLocation()
  const [mobileOpen, setMobileOpen] = useState(false)

  const visibleItems = NAV_ITEMS.filter(item => !item.adminOnly || isAdmin)

  return (
    <div style={{ display: 'flex', minHeight: '100vh', background: '#f5f5f3' }}>
      {/* Sidebar desktop */}
      <aside style={{
        width: '220px', background: '#fff', borderRight: '1px solid #e5e3dc',
        display: 'flex', flexDirection: 'column', position: 'sticky', top: 0, height: '100vh',
        flexShrink: 0,
      }} className="desktop-sidebar">
        <SidebarContent visibleItems={visibleItems} location={location} profile={profile} signOut={signOut} isAdmin={isAdmin} />
      </aside>

      {/* Mobile header */}
      <div style={{ flex: 1, display: 'flex', flexDirection: 'column', minWidth: 0 }}>
        <header style={{
          background: '#fff', borderBottom: '1px solid #e5e3dc', padding: '12px 16px',
          display: 'flex', alignItems: 'center', justifyContent: 'space-between',
          position: 'sticky', top: 0, zIndex: 100,
        }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
            <button onClick={() => setMobileOpen(!mobileOpen)} style={{
              background: 'none', border: 'none', cursor: 'pointer', fontSize: '20px', padding: '4px',
              display: 'block',
            }} aria-label="Menu">☰</button>
            <span style={{ fontSize: '16px', fontWeight: 700, color: '#1a1a18' }}>🪟 Alu'Topia</span>
          </div>
          <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
            <span style={{ fontSize: '12px', color: '#888780' }}>{profile?.prenom || profile?.email}</span>
            <span style={{
              fontSize: '10px', padding: '2px 7px', borderRadius: '20px', fontWeight: 500,
              background: isAdmin ? '#E6F1FB' : '#eaf3de',
              color: isAdmin ? '#185FA5' : '#3B6D11',
            }}>{isAdmin ? 'Admin' : 'Atelier'}</span>
          </div>
        </header>

        {/* Mobile drawer */}
        {mobileOpen && (
          <>
            <div onClick={() => setMobileOpen(false)} style={{
              position: 'fixed', inset: 0, background: 'rgba(0,0,0,.4)', zIndex: 200,
            }} />
            <div style={{
              position: 'fixed', left: 0, top: 0, bottom: 0, width: '260px',
              background: '#fff', zIndex: 201, borderRight: '1px solid #e5e3dc', overflowY: 'auto',
            }}>
              <SidebarContent visibleItems={visibleItems} location={location} profile={profile} signOut={signOut} isAdmin={isAdmin} onNavClick={() => setMobileOpen(false)} />
            </div>
          </>
        )}

        {/* Page content */}
        <main style={{ flex: 1, padding: '20px', maxWidth: '1100px', width: '100%', margin: '0 auto' }}>
          {children}
        </main>
      </div>

      <style>{`
        @media (min-width: 768px) {
          .desktop-sidebar { display: flex !important; }
          header button[aria-label="Menu"] { display: none !important; }
        }
        @media (max-width: 767px) {
          .desktop-sidebar { display: none !important; }
        }
      `}</style>
    </div>
  )
}

function SidebarContent({ visibleItems, location, profile, signOut, isAdmin, onNavClick }) {
  return (
    <>
      <div style={{ padding: '20px 16px 12px', borderBottom: '1px solid #e5e3dc' }}>
        <div style={{ fontSize: '18px', fontWeight: 700, color: '#1a1a18' }}>🪟 Alu'Topia</div>
        <div style={{ fontSize: '11px', color: '#888780', marginTop: '2px' }}>Gestion fabrication</div>
      </div>

      <nav style={{ flex: 1, padding: '12px 8px', overflowY: 'auto' }}>
        {visibleItems.map(item => {
          const active = location.pathname === item.path
          return (
            <Link key={item.path} to={item.path} onClick={onNavClick} style={{
              display: 'flex', alignItems: 'center', gap: '10px', padding: '9px 10px',
              borderRadius: '8px', textDecoration: 'none', marginBottom: '2px',
              background: active ? '#E6F1FB' : 'transparent',
              color: active ? '#185FA5' : '#444441',
              fontWeight: active ? 600 : 400, fontSize: '13px',
              transition: 'all .15s',
            }}>
              <span>{item.icon}</span>
              <span>{item.label}</span>
              {item.adminOnly && !active && (
                <span style={{ marginLeft: 'auto', fontSize: '9px', color: '#888780', background: '#f1efe8', padding: '1px 5px', borderRadius: '4px' }}>admin</span>
              )}
            </Link>
          )
        })}
      </nav>

      <div style={{ padding: '12px', borderTop: '1px solid #e5e3dc' }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: '8px', marginBottom: '10px' }}>
          <div style={{
            width: '32px', height: '32px', borderRadius: '50%', background: '#E6F1FB',
            display: 'flex', alignItems: 'center', justifyContent: 'center',
            fontSize: '13px', fontWeight: 600, color: '#185FA5', flexShrink: 0,
          }}>
            {(profile?.prenom || profile?.email || '?')[0].toUpperCase()}
          </div>
          <div style={{ minWidth: 0 }}>
            <div style={{ fontSize: '12px', fontWeight: 500, color: '#1a1a18', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
              {profile?.prenom || 'Utilisateur'}
            </div>
            <div style={{ fontSize: '10px', color: '#888780' }}>
              {isAdmin ? '👑 Administrateur' : '🔧 Atelier'}
            </div>
          </div>
        </div>
        <Button onClick={signOut} style={{ width: '100%', justifyContent: 'center', fontSize: '12px' }} size="sm">
          Déconnexion
        </Button>
      </div>
    </>
  )
}
