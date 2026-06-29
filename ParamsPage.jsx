import { useState } from 'react'
import { useVolets, useParams, useStock } from '../hooks/useData'
import { getOptimisationComplete, getCouleurVolet } from '../lib/optimisation'
import { Card, CardTitle, Badge, Button } from '../components/UI'

const SECTIONS = [
  { key: 'lames',      label: 'Lames',                   stockType: 'lame',          stockCouleur: 'blanc' },
  { key: 'coffresSup', label: 'Coffres (partie sup.)',    stockType: 'coffre137-sup', stockCouleur: null },
  { key: 'coffresInf', label: 'Coffres (partie inf.)',    stockType: 'coffre137-inf', stockCouleur: null },
  { key: 'coulisses',  label: 'Coulisses',                stockType: 'coulisse',      stockCouleur: null },
]

// Regrouper les barres identiques (même plan de coupe)
function grouperBarres(barres) {
  const groupes = []
  barres.forEach(barre => {
    const cle = barre.segments.map(s => `${s.longueur}`).join('|') + `|${barre.restant}`
    const exist = groupes.find(g => g.cle === cle)
    if (exist) {
      exist.count++
    } else {
      groupes.push({ cle, barre, count: 1 })
    }
  })
  return groupes
}

export default function DebitPage() {
  const { volets, loading: vLoading } = useVolets()
  const { params, loading: pLoading } = useParams()
  const { stockBarres, loading: sLoading } = useStock()
  const [activeSection, setActiveSection] = useState('lames')

  if (vLoading || pLoading || sLoading) return <div style={{ padding: '40px', textAlign: 'center', color: '#888780' }}>Chargement…</div>
  if (!volets.length) return (
    <div>
      <h1 style={{ fontSize: '22px', fontWeight: 700, marginBottom: '16px' }}>Débit optimisé</h1>
      <Card><p style={{ color: '#888780', fontSize: '13px' }}>Aucun volet saisi. Ajoutez des volets d'abord.</p></Card>
    </div>
  )

  const longBarre = params?.long_barre || 6000
  const opt = getOptimisationComplete(volets, longBarre)

  const section = SECTIONS.find(s => s.key === activeSection)
  const barres = opt[activeSection] || []
  const groupes = grouperBarres(barres)
  const stockBarre = stockBarres.find(b => b.type === section.stockType && (section.stockCouleur ? b.couleur === section.stockCouleur : true))
  const stockDispo = stockBarre?.stock || 0
  const manque = barres.length - stockDispo
  const totalChute = barres.reduce((s, b) => s + b.restant, 0)
  const rendement = barres.length > 0 ? ((1 - totalChute / (barres.length * longBarre)) * 100).toFixed(1) : 100

  const voletIdxMap = {}
  volets.forEach((v, i) => { voletIdxMap[v.id] = i })

  function exportPlanDebit() {
    const rows = [['Profilé', 'N° barre', 'Qté identiques', 'N° pièce', 'Volet réf.', 'Longueur (mm)', 'Chute barre (mm)']]
    SECTIONS.forEach(sec => {
      const bs = opt[sec.key] || []
      const gs = grouperBarres(bs)
      let bi = 0
      gs.forEach(g => {
        g.barre.segments.forEach((seg, si) => {
          rows.push([sec.label, bi + 1, g.count > 1 ? `×${g.count}` : '1', si + 1, `${seg.voletRef}`, seg.longueur, si === 0 ? g.barre.restant : ''])
        })
        bi += g.count
      })
    })
    const csv = rows.map(r => r.join(';')).join('\n')
    const blob = new Blob(['\ufeff' + csv], { type: 'text/csv;charset=utf-8' })
    const a = document.createElement('a'); a.href = URL.createObjectURL(blob); a.download = 'plan_debit.csv'; a.click()
  }

  return (
    <div>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: '20px', flexWrap: 'wrap', gap: '12px' }}>
        <div>
          <h1 style={{ fontSize: '22px', fontWeight: 700 }}>Débit optimisé</h1>
          <p style={{ fontSize: '13px', color: '#888780', marginTop: '2px' }}>
            Optimisation FFD — barres identiques regroupées · {groupes.length} type{groupes.length !== 1 ? 's' : ''} de coupe pour {barres.length} barre{barres.length !== 1 ? 's' : ''}
          </p>
        </div>
        <Button onClick={exportPlanDebit}>✂️ Exporter plan CSV</Button>
      </div>

      {/* Résumé global */}
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(160px, 1fr))', gap: '10px', marginBottom: '20px' }}>
        {SECTIONS.map(sec => {
          const bs = opt[sec.key] || []
          const gs = grouperBarres(bs)
          const sb = stockBarres.find(b => b.type === sec.stockType && (sec.stockCouleur ? b.couleur === sec.stockCouleur : true))
          const stock = sb?.stock || 0
          const ok = stock >= bs.length
          const tc = bs.reduce((s, b) => s + b.restant, 0)
          const rend = bs.length > 0 ? ((1 - tc / (bs.length * longBarre)) * 100).toFixed(1) : '—'
          return (
            <div key={sec.key} onClick={() => setActiveSection(sec.key)} style={{
              background: '#fff', border: `2px solid ${activeSection === sec.key ? '#2a78d6' : '#e5e3dc'}`,
              borderRadius: '10px', padding: '12px', cursor: 'pointer', transition: 'all .15s',
            }}>
              <div style={{ fontSize: '11px', color: '#888780', marginBottom: '4px' }}>{sec.label}</div>
              <div style={{ fontSize: '18px', fontWeight: 700, color: '#1a1a18' }}>{bs.length} barre{bs.length !== 1 ? 's' : ''}</div>
              <div style={{ fontSize: '11px', color: '#00aea3', marginTop: '2px' }}>{gs.length} type{gs.length !== 1 ? 's' : ''} de coupe</div>
              <div style={{ display: 'flex', gap: '5px', marginTop: '5px', flexWrap: 'wrap' }}>
                <Badge variant={ok ? 'ok' : 'crit'}>{ok ? `Stock OK (${stock})` : `Manque ${bs.length - stock}`}</Badge>
                <Badge variant="gray">Rend. {rend}%</Badge>
              </div>
            </div>
          )
        })}
      </div>

      {/* Détail section active */}
      <Card>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '14px', flexWrap: 'wrap', gap: '8px' }}>
          <CardTitle icon="✂️">{section.label} — {barres.length} barre{barres.length !== 1 ? 's' : ''} · {groupes.length} type{groupes.length !== 1 ? 's' : ''} de coupe</CardTitle>
          <div style={{ display: 'flex', gap: '6px', flexWrap: 'wrap' }}>
            <Badge variant={manque <= 0 ? 'ok' : 'crit'}>Stock : {stockDispo}</Badge>
            <Badge variant="gray">Rendement : {rendement}%</Badge>
            <Badge variant="warn">Chute totale : {(totalChute / 1000).toFixed(2)} m</Badge>
          </div>
        </div>

        {barres.length === 0 ? (
          <p style={{ color: '#888780', fontSize: '13px' }}>Aucune pièce à couper pour ce profilé.</p>
        ) : (
          <>
            {/* Légende volets */}
            <div style={{ display: 'flex', flexWrap: 'wrap', gap: '8px', marginBottom: '14px' }}>
              {volets.map((v, vi) => (
                <div key={v.id} style={{ display: 'flex', alignItems: 'center', gap: '5px', fontSize: '12px', color: '#5F5E5A' }}>
                  <span style={{ width: '12px', height: '12px', borderRadius: '3px', background: getCouleurVolet(vi), flexShrink: 0 }} />
                  #{v.id.slice(0, 4)} {v.ref_client}
                </div>
              ))}
              <div style={{ display: 'flex', alignItems: 'center', gap: '5px', fontSize: '12px', color: '#5F5E5A' }}>
                <span style={{ width: '12px', height: '12px', borderRadius: '3px', background: '#f1efe8', border: '1px solid #d3d1c7', flexShrink: 0 }} />
                Chute
              </div>
            </div>

            {/* Visualisation regroupée */}
            <div style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
              {groupes.map((groupe, gi) => {
                const barre = groupe.barre
                const chutePct = (barre.restant / longBarre * 100).toFixed(1)
                return (
                  <div key={gi} style={{ background: groupe.count > 1 ? '#f0fffe' : '#fafaf8', border: `1px solid ${groupe.count > 1 ? '#b2e8e4' : '#e5e3dc'}`, borderRadius: '8px', padding: '10px' }}>
                    <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '6px', fontSize: '12px', color: '#5F5E5A' }}>
                      <span style={{ fontWeight: groupe.count > 1 ? 700 : 400, color: groupe.count > 1 ? '#00aea3' : '#5F5E5A' }}>
                        {groupe.count > 1 ? `× ${groupe.count} barres identiques` : '× 1 barre'} — {barre.segments.length} pièce{barre.segments.length !== 1 ? 's' : ''} par barre
                      </span>
                      <span style={{
                        background: barre.restant < 300 ? '#eaf3de' : '#faeeda',
                        color: barre.restant < 300 ? '#3B6D11' : '#854F0B',
                        padding: '1px 7px', borderRadius: '10px', fontWeight: 500, fontSize: '11px',
                      }}>
                        Chute : {barre.restant} mm ({chutePct}%)
                      </span>
                    </div>
                    <div style={{ display: 'flex', height: '28px', borderRadius: '4px', overflow: 'hidden', border: '1px solid #e5e3dc', width: '100%' }}>
                      {barre.segments.map((seg, si) => {
                        const pct = (seg.longueur / longBarre * 100).toFixed(3)
                        const vi = voletIdxMap[seg.voletId] ?? 0
                        const bg = getCouleurVolet(vi)
                        return (
                          <div key={si} title={`${seg.voletRef} — ${seg.longueur}mm`} style={{
                            width: `${pct}%`, background: bg, display: 'flex', alignItems: 'center',
                            justifyContent: 'center', color: 'white', fontSize: '10px', fontWeight: 600,
                            overflow: 'hidden', minWidth: '2px', flexShrink: 0,
                          }}>
                            {seg.longueur > 500 ? `${seg.longueur}` : ''}
                          </div>
                        )
                      })}
                      {barre.restant > 0 && (
                        <div style={{
                          width: `${(barre.restant / longBarre * 100).toFixed(3)}%`,
                          background: '#f1efe8', borderLeft: '1px solid #d3d1c7', flexShrink: 0,
                          display: 'flex', alignItems: 'center', justifyContent: 'center',
                          fontSize: '9px', color: '#888780', overflow: 'hidden',
                        }}>
                          {barre.restant > 400 ? `${barre.restant}mm` : ''}
                        </div>
                      )}
                    </div>
                    <div style={{ display: 'flex', flexWrap: 'wrap', gap: '4px', marginTop: '6px' }}>
                      {barre.segments.map((seg, si) => {
                        const vi = voletIdxMap[seg.voletId] ?? 0
                        return (
                          <span key={si} style={{
                            fontSize: '10px', padding: '1px 6px', borderRadius: '4px',
                            background: getCouleurVolet(vi) + '22',
                            color: getCouleurVolet(vi), border: `1px solid ${getCouleurVolet(vi)}44`,
                          }}>
                            {seg.voletRef} · {seg.longueur}mm
                          </span>
                        )
                      })}
                    </div>
                  </div>
                )
              })}
            </div>
          </>
        )}
      </Card>
    </div>
  )
}
