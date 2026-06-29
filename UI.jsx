// Composants UI partagés

export function Badge({ children, variant = 'gray' }) {
  const styles = {
    ok:   { background: '#eaf3de', color: '#3B6D11', border: '1px solid #c0dd97' },
    warn: { background: '#faeeda', color: '#854F0B', border: '1px solid #FAC775' },
    crit: { background: '#fcebeb', color: '#A32D2D', border: '1px solid #F7C1C1' },
    blue: { background: '#E6F1FB', color: '#185FA5', border: '1px solid #B5D4F4' },
    gray: { background: '#f1efe8', color: '#5F5E5A', border: '1px solid #D3D1C7' },
  }
  return (
    <span style={{
      ...styles[variant],
      display: 'inline-flex', alignItems: 'center', padding: '2px 8px',
      borderRadius: '20px', fontSize: '11px', fontWeight: 500, gap: '3px',
    }}>
      {children}
    </span>
  )
}

export function Alert({ children, variant = 'warn' }) {
  const styles = {
    warn: { background: '#faeeda', color: '#854F0B', border: '1px solid #FAC775' },
    crit: { background: '#fcebeb', color: '#A32D2D', border: '1px solid #F7C1C1' },
    info: { background: '#E6F1FB', color: '#185FA5', border: '1px solid #B5D4F4' },
    ok:   { background: '#eaf3de', color: '#3B6D11', border: '1px solid #c0dd97' },
  }
  return (
    <div style={{
      ...styles[variant],
      borderRadius: '8px', padding: '10px 14px', marginBottom: '10px',
      fontSize: '13px', display: 'flex', alignItems: 'flex-start', gap: '8px',
    }}>
      {children}
    </div>
  )
}

export function Card({ children, style = {} }) {
  return (
    <div style={{
      background: '#fff', border: '1px solid #e5e3dc', borderRadius: '12px',
      padding: '16px', marginBottom: '12px', ...style,
    }}>
      {children}
    </div>
  )
}

export function CardTitle({ children, icon }) {
  return (
    <div style={{
      fontSize: '14px', fontWeight: 600, marginBottom: '12px',
      display: 'flex', alignItems: 'center', gap: '8px', color: '#1a1a18',
    }}>
      {icon && <span style={{ fontSize: '16px' }}>{icon}</span>}
      {children}
    </div>
  )
}

export function Button({ children, onClick, variant = 'default', disabled = false, size = 'md', style = {}, type = 'button' }) {
  const base = {
    display: 'inline-flex', alignItems: 'center', gap: '6px',
    border: '1px solid', borderRadius: '8px', cursor: disabled ? 'not-allowed' : 'pointer',
    fontFamily: 'inherit', fontWeight: 500, transition: 'all .15s', opacity: disabled ? .5 : 1,
  }
  const sizes = {
    sm: { padding: '4px 10px', fontSize: '12px' },
    md: { padding: '8px 14px', fontSize: '13px' },
    lg: { padding: '10px 18px', fontSize: '14px' },
  }
  const variants = {
    default: { background: '#fff', color: '#1a1a18', borderColor: '#c3c2b7' },
    primary: { background: '#2a78d6', color: '#fff', borderColor: '#2a78d6' },
    danger:  { background: '#fcebeb', color: '#A32D2D', borderColor: '#F7C1C1' },
    success: { background: '#eaf3de', color: '#3B6D11', borderColor: '#c0dd97' },
  }
  return (
    <button type={type} onClick={onClick} disabled={disabled}
      style={{ ...base, ...sizes[size], ...variants[variant], ...style }}>
      {children}
    </button>
  )
}

export function Input({ label, id, ...props }) {
  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '4px' }}>
      {label && <label htmlFor={id} style={{ fontSize: '12px', color: '#5F5E5A', fontWeight: 500 }}>{label}</label>}
      <input id={id} style={{
        padding: '7px 10px', border: '1px solid #c3c2b7', borderRadius: '8px',
        background: '#fff', color: '#1a1a18', fontSize: '13px', fontFamily: 'inherit', width: '100%',
        outline: 'none',
      }} {...props} />
    </div>
  )
}

export function Select({ label, id, children, ...props }) {
  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '4px' }}>
      {label && <label htmlFor={id} style={{ fontSize: '12px', color: '#5F5E5A', fontWeight: 500 }}>{label}</label>}
      <select id={id} style={{
        padding: '7px 10px', border: '1px solid #c3c2b7', borderRadius: '8px',
        background: '#fff', color: '#1a1a18', fontSize: '13px', fontFamily: 'inherit', width: '100%',
      }} {...props}>
        {children}
      </select>
    </div>
  )
}

export function Spinner() {
  return (
    <div style={{
      width: '20px', height: '20px', border: '2px solid #e5e3dc',
      borderTopColor: '#2a78d6', borderRadius: '50%',
      animation: 'spin .7s linear infinite', display: 'inline-block',
    }} />
  )
}

// Barre de progression
export function ProgressBar({ value, max, variant = 'ok' }) {
  const pct = max > 0 ? Math.min(100, (value / max) * 100) : 100
  const colors = { ok: '#639922', warn: '#BA7517', crit: '#E24B4A' }
  return (
    <div style={{ height: '6px', background: '#f1efe8', borderRadius: '3px', overflow: 'hidden', flex: 1 }}>
      <div style={{ height: '100%', width: `${pct}%`, background: colors[variant], borderRadius: '3px', transition: 'width .3s' }} />
    </div>
  )
}

// Tableau générique
export function Table({ headers, children, style = {} }) {
  return (
    <div style={{ overflowX: 'auto' }}>
      <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: '13px', ...style }}>
        <thead>
          <tr>
            {headers.map((h, i) => (
              <th key={i} style={{
                textAlign: 'left', padding: '8px 10px', fontSize: '11px', fontWeight: 600,
                color: '#888780', borderBottom: '1px solid #e5e3dc', textTransform: 'uppercase',
                letterSpacing: '.4px', whiteSpace: 'nowrap',
              }}>{h}</th>
            ))}
          </tr>
        </thead>
        <tbody>{children}</tbody>
      </table>
    </div>
  )
}

export function Tr({ children, onClick }) {
  return (
    <tr onClick={onClick} style={{ cursor: onClick ? 'pointer' : 'default' }}
      onMouseEnter={e => e.currentTarget.style.background = '#fafaf8'}
      onMouseLeave={e => e.currentTarget.style.background = 'transparent'}>
      {children}
    </tr>
  )
}

export function Td({ children, style = {} }) {
  return <td style={{ padding: '8px 10px', borderBottom: '1px solid #f0ede8', verticalAlign: 'middle', ...style }}>{children}</td>
}

export function MetricCard({ label, value, variant = 'default' }) {
  const colors = { default: '#1a1a18', ok: '#3B6D11', warn: '#854F0B', crit: '#A32D2D' }
  return (
    <div style={{ background: '#fafaf8', borderRadius: '8px', padding: '12px', border: '1px solid #e5e3dc' }}>
      <div style={{ fontSize: '10px', color: '#888780', textTransform: 'uppercase', letterSpacing: '.4px', marginBottom: '4px' }}>{label}</div>
      <div style={{ fontSize: '22px', fontWeight: 600, color: colors[variant] }}>{value}</div>
    </div>
  )
}

export function ColorDot({ color }) {
  const bg = color === 'blanc' ? '#f0ede8' : '#3d3d3d'
  return <span style={{ width: '10px', height: '10px', borderRadius: '50%', background: bg, border: '1px solid #d3d1c7', display: 'inline-block', marginRight: '5px', flexShrink: 0 }} />
}
