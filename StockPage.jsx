import { useState } from 'react'
import { useStock, useVolets, useParams } from './useData'
import { getBarresNecessaires, getBesoinsAccessoires, getPiecesParVoletFromParams } from './optimisation'
import { useAuth } from './useAuth'
import { Card, CardTitle, Badge, Table, Tr, Td, ColorDot } from './UI'

const TABS = ['Barres profilés', 'Accessoires', 'Moteurs']

export default function StockPage() {
  const { stockBarres, stockAcc, stockMoteurs, loading, updateBarre, updateAcc, updateMoteur } = useStock()
  const { volets } = useVolets()
  const { params } = useParams()
  const { isAdmin } = useAuth()
  const [tab, setTab] = useState(0)

  if (loading) return <div style={{ padding: '40px', textAlign: 'center', color: '#888780' }}>Chargement…</div>

  const piecesParVolet = getPiecesParVoletFromParams(params)
  const bb = getBarresNecessaires(volets, params?.long_barre || 6000)
  const ba = getBesoinsAccessoires(volets, piecesParVolet)

  const besoinsBarresMap = {
    'lame': bb.lames, 'coffre137-sup': bb.coffresSup, 'coffre137-inf': bb.coffresInf,
    'coffre165-sup': bb.coffresSup, 'coffre165-inf': bb.coffresInf, 'coulisse': bb.coulisses,
  }
  const besoinsAccMap = { flasques: ba.flasques, joues: ba.joues, manchon: ba.manchons, attaches: ba.attaches, tulipages: ba.tulipages, bouchons: ba.bouchons }

  function StockInput({ value, onSave, disabled }) {
    const [v, setV] = useState(value)
    return (
      <div style={{ display: 'flex', gap: '4px', alignItems: 'center' }}>
        <input type="number" value={v} onChange={e => setV(+e.target.value)} disabled={disabled}
          style={{ width: '65px', padding: '4px 7px', border: '1px solid #c3c2b7', borderRadius: '6px', fontSize: '12px', textAlign: 'center', background: disabled ? '#f5f5f3' : '#fff' }} />
        {!disabled && (
          <button onClick={() => onSave(v)} style={{ padding: '4px 8px', background: '#eaf3de', border: '1px solid #c0dd97', borderRadius: '6px', cursor: 'pointer', fontSize: '11px', color: '#3B6D11' }}>✓</button>
        )}
      </div>
    )
  }

  return (
    <div>
      <div style={{ marginBottom: '20px' }}>
        <h1 style={{ fontSize: '22px', fontWeight: 700 }}>Stock</h1>
        <p style={{ fontSize: '13px', color: '#888780', marginTop: '2px' }}>
          {isAdmin ? 'Cliquez sur ✓ pour valider chaque modification.' : 'Consultation du stock (lecture seule).'}
        </p>
      </div>

      {/* Tabs */}
      <div style={{ display: 'flex', gap: '6px', marginBottom: '14px', flexWrap: 'wrap' }}>
        {TABS.map((t, i) => (
          <button key={t} onClick={() => setTab(i)} style={{
            padding: '6px 14px', border: '1px solid', borderRadius: '20px', cursor: 'pointer',
            fontSize: '12px', fontWeight: tab === i ? 600 : 400,
            background: tab === i ? '#E6F1FB' : 'transparent',
            borderColor: tab === i ? '#B5D4F4' : '#d3d1c7',
            color: tab === i ? '#185FA5' : '#5F5E5A',
          }}>{t}</button>
        ))}
      </div>

      {tab === 0 && (
        <Card>
          <CardTitle icon="📏">Profilés — barres de {params?.long_barre || 6000}mm</CardTitle>
          <Table headers={['Profilé', 'Couleur', 'Référence', 'Stock (barres)', 'Linéaire (m)', 'Besoin (barres)', 'Solde', 'État']}>
            {stockBarres.map(b => {
              const besoin = besoinsBarresMap[b.type] || 0
              const d = b.stock - besoin
              const v = d >= 0 ? 'ok' : d > -2 ? 'warn' : 'crit'
              return (
                <Tr key={b.id}>
                  <Td>{b.nom}</Td>
                  <Td><ColorDot color={b.couleur} />{b.couleur === 'blanc' ? 'Blanc' : 'Anthracite'}</Td>
                  <Td style={{ fontFamily: 'monospace', fontSize: '11px', color: '#888780' }}>{b.reference}</Td>
                  <Td><StockInput value={b.stock} onSave={v => updateBarre(b.id, v)} disabled={!isAdmin} /></Td>
                  <Td style={{ color: '#5F5E5A' }}>{((b.stock * (params?.long_barre || 6000)) / 1000).toFixed(0)} m</Td>
                  <Td>{besoin}</Td>
                  <Td style={{ fontWeight: 600, color: v === 'ok' ? '#3B6D11' : v === 'warn' ? '#854F0B' : '#A32D2D' }}>
                    {d >= 0 ? '+' : ''}{d}
                  </Td>
                  <Td><Badge variant={v}>{d >= 0 ? 'OK' : d > -2 ? 'Faible' : 'Rupture'}</Badge></Td>
                </Tr>
              )
            })}
          </Table>
        </Card>
      )}

      {tab === 1 && (
        <Card>
          <CardTitle icon="🔧">Accessoires et petites fournitures</CardTitle>
          <Table headers={['Pièce', 'Stock (unités)', 'Besoin', 'Solde', 'État']}>
            {stockAcc.map(a => {
              const besoin = besoinsAccMap[a.type_acc] || 0
              const d = a.stock - besoin
              const v = d >= 0 ? 'ok' : d > -3 ? 'warn' : 'crit'
              return (
                <Tr key={a.id}>
                  <Td>{a.nom}</Td>
                  <Td><StockInput value={a.stock} onSave={v => updateAcc(a.id, v)} disabled={!isAdmin} /></Td>
                  <Td>{besoin}</Td>
                  <Td style={{ fontWeight: 600, color: v === 'ok' ? '#3B6D11' : v === 'warn' ? '#854F0B' : '#A32D2D' }}>
                    {d >= 0 ? '+' : ''}{d}
                  </Td>
                  <Td><Badge variant={v}>{d >= 0 ? 'OK' : d > -3 ? 'Faible' : 'Rupture'}</Badge></Td>
                </Tr>
              )
            })}
          </Table>
        </Card>
      )}

      {tab === 2 && (
        <Card>
          <CardTitle icon="⚡">Moteurs</CardTitle>
          <Table headers={['Référence', 'Marque', 'Type', 'Stock', 'État']}>
            {stockMoteurs.map(m => (
              <Tr key={m.id}>
                <Td style={{ fontFamily: 'monospace', fontSize: '11px' }}>{m.reference}</Td>
                <Td>{m.marque}</Td>
                <Td>{m.type_moteur_label || m.type_moteur}</Td>
                <Td><StockInput value={m.stock} onSave={v => updateMoteur(m.id, v)} disabled={!isAdmin} /></Td>
                <Td><Badge variant={m.stock > 0 ? 'ok' : 'crit'}>{m.stock > 0 ? `${m.stock} en stock` : 'Rupture'}</Badge></Td>
              </Tr>
            ))}
          </Table>
        </Card>
      )}
    </div>
  )
}
