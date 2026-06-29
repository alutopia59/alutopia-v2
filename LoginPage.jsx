import { useState } from 'react'
import { useVolets, useStock, useParams } from '../hooks/useData'
import { getBarresNecessaires, getBesoinsAccessoires, getPiecesParVoletFromParams } from '../lib/optimisation'
import { Card, CardTitle, MetricCard, Badge, Table, Tr, Td, Alert, ProgressBar, Button, ColorDot } from '../components/UI'
import { useAuth } from '../hooks/useAuth'
import { supabase } from '../lib/supabase'

export default function DashboardPage() {
  const { volets, loading: vLoading, updateVolet } = useVolets()
  const { stockBarres, stockAcc, stockMoteurs, loading: sLoading } = useStock()
  const { params, loading: pLoading } = useParams()
  const { isAdmin } = useAuth()

  if (vLoading || sLoading || pLoading) return <PageLoader />

  const pv = getPiecesParVoletFromParams(params)
  const bb = getBarresNecessaires(volets, params?.long_barre || 6000)
  const ba = getBesoinsAccessoires(volets, pv)
  const alerts = genererAlertes(bb, ba, stockBarres, stockAcc, stockMoteurs)

  const lameB = stockBarres.find(b => b.type === 'lame' && b.couleur === 'blanc')
  const cof137Sup = stockBarres.find(b => b.type === 'coffre137-sup')
  const cof137Inf = stockBarres.find(b => b.type === 'coffre137-inf')
  const coulisse = stockBarres.find(b => b.type === 'coulisse')
  const totMoteurs = stockMoteurs.reduce((s, m) => s + m.stock, 0)

  async function toggleStatut(volet) {
    const newStatut = volet.statut === 'termine' ? 'en_cours' : 'termine'
    await updateVolet(volet.id, { statut: newStatut })
  }

  const voletsEnCours = volets.filter(v => v.statut !== 'termine')
  const voletsTermines = volets.filter(v => v.statut === 'termine')

  return (
    <div>
      <div style={{ marginBottom: '20px' }}>
        <h1 style={{ fontSize: '22px', fontWeight: 700, color: '#1a1a18' }}>Tableau de bord</h1>
        <p style={{ fontSize: '13px', color: '#888780', marginTop: '2px' }}>Vue d'ensemble de la fabrication et du stock</p>
      </div>

      {alerts.map((a, i) => (
        <Alert key={i} variant={a.lvl}>
          {a.lvl === 'crit' ? '🔴' : '🟡'} {a.msg}
        </Alert>
      ))}

      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(130px, 1fr))', gap: '10px', marginBottom: '20px' }}>
        <MetricCard label="Volets à fabriquer" value={voletsEnCours.length} variant={voletsEnCours.length > 0 ? 'ok' : 'default'} />
        <MetricCard label="Volets terminés" value={voletsTermines.length} variant={voletsTermines.length > 0 ? 'ok' : 'default'} />
        <MetricCard label="Barres lames nécessaires" value={bb.lames} />
        <MetricCard label="Alertes stock" value={alerts.length} variant={alerts.filter(a => a.lvl === 'crit').length > 0 ? 'crit' : alerts.length > 0 ? 'warn' : 'ok'} />
      </div>

      {/* Volets en cours */}
      <Card>
        <CardTitle icon="🪟">Volets en fabrication ({voletsEnCours.length})</CardTitle>
        {voletsEnCours.length === 0 ? (
          <p style={{ color: '#888780', fontSize: '13px', padding: '12px 0' }}>
            Tous les volets sont terminés ! 🎉
          </p>
        ) : (
          <Table headers={['✓', 'Réf. client', 'Dim. L×H', 'Qté', 'Couleur', 'L. lame', 'Lames total', 'Moteur', 'Statut']}>
            {voletsEnCours.map(v => (
              <Tr key={v.id}>
                <Td>
                  <input
                    type="checkbox"
                    checked={false}
                    onChange={() => toggleStatut(v)}
                    style={{ width: '18px', height: '18px', cursor: 'pointer', accentColor: '#00aea3' }}
                    title="Cocher = Terminé"
                  />
                </Td>
                <Td><strong>{v.ref_client}</strong></Td>
                <Td style={{ fontFamily: 'monospace', fontSize: '12px' }}>{v.largeur}×{v.hauteur} mm</Td>
                <Td><strong>{v.qty}</strong></Td>
                <Td><ColorDot color={v.couleur} />{v.couleur === 'blanc' ? 'Blanc' : 'Anthracite'}</Td>
                <Td style={{ fontFamily: 'monospace' }}>{v.largeur_lame} mm</Td>
                <Td>{v.lame_total}</Td>
                <Td style={{ fontSize: '11px', color: '#888780' }}>{v.motorisation}</Td>
                <Td><Badge variant="warn">En cours</Badge></Td>
              </Tr>
            ))}
          </Table>
        )}
      </Card>

      {/* Volets terminés */}
      {voletsTermines.length > 0 && (
        <Card>
          <CardTitle icon="✅">Volets terminés ({voletsTermines.length})</CardTitle>
          <Table headers={['✓', 'Réf. client', 'Dim. L×H', 'Qté', 'Couleur', 'Moteur', 'Statut']}>
            {voletsTermines.map(v => (
              <Tr key={v.id} style={{ opacity: 0.7 }}>
                <Td>
                  <input
                    type="checkbox"
                    checked={true}
                    onChange={() => toggleStatut(v)}
                    style={{ width: '18px', height: '18px', cursor: 'pointer', accentColor: '#00aea3' }}
                    title="Décocher = Remettre en cours"
                  />
                </Td>
                <Td><strong style={{ textDecoration: 'line-through' }}>{v.ref_client}</strong></Td>
                <Td style={{ fontFamily: 'monospace', fontSize: '12px' }}>{v.largeur}×{v.hauteur} mm</Td>
                <Td><strong>{v.qty}</strong></Td>
                <Td><ColorDot color={v.couleur} />{v.couleur === 'blanc' ? 'Blanc' : 'Anthracite'}</Td>
                <Td style={{ fontSize: '11px', color: '#888780' }}>{v.motorisation}</Td>
                <Td><Badge variant="ok">Terminé ✓</Badge></Td>
              </Tr>
            ))}
          </Table>
        </Card>
      )}

      <Card>
        <CardTitle icon="📦">Besoins vs stock (barres, avec chutes)</CardTitle>
        <Table headers={['Profilé', 'Stock (barres)', 'Barres nécessaires', 'Solde', 'État']}>
          {[
            { nom: 'Lames blanc', stock: lameB?.stock || 0, besoin: bb.lames },
            { nom: 'Coffres 137 sup.', stock: cof137Sup?.stock || 0, besoin: bb.coffresSup },
            { nom: 'Coffres 137 inf.', stock: cof137Inf?.stock || 0, besoin: bb.coffresInf },
            { nom: 'Coulisses', stock: coulisse?.stock || 0, besoin: bb.coulisses },
            { nom: 'Moteurs', stock: totMoteurs, besoin: ba.moteurs },
          ].map((r, i) => {
            const d = r.stock - r.besoin
            const variant = d >= 0 ? 'ok' : d > -2 ? 'warn' : 'crit'
            return (
              <Tr key={i}>
                <Td>{r.nom}</Td>
                <Td>{r.stock}</Td>
                <Td>{r.besoin}</Td>
                <Td>
                  <div style={{ display: 'flex', alignItems: 'center', gap: '8px', minWidth: '120px' }}>
                    <ProgressBar value={r.stock} max={r.besoin} variant={variant} />
                    <span style={{ fontSize: '12px', fontWeight: 500, color: variant === 'ok' ? '#3B6D11' : variant === 'warn' ? '#854F0B' : '#A32D2D', minWidth: '30px' }}>
                      {d >= 0 ? '+' : ''}{d}
                    </span>
                  </div>
                </Td>
                <Td><Badge variant={variant}>{d >= 0 ? 'OK' : d > -2 ? 'Faible' : 'Rupture'}</Badge></Td>
              </Tr>
            )
          })}
        </Table>
      </Card>
    </div>
  )
}

function genererAlertes(bb, ba, stockBarres, stockAcc, stockMoteurs) {
  const al = []
  const lameB = stockBarres.find(b => b.type === 'lame' && b.couleur === 'blanc')
  if ((lameB?.stock || 0) < bb.lames) al.push({ lvl: 'crit', msg: `Lames blanc insuffisantes — stock: ${lameB?.stock || 0} barres, besoin: ${bb.lames} barres` })
  const totM = stockMoteurs.reduce((s, m) => s + m.stock, 0)
  if (totM < ba.moteurs) al.push({ lvl: 'crit', msg: `Moteurs insuffisants — stock: ${totM}, besoin: ${ba.moteurs}` })
  const coul = stockBarres.find(b => b.type === 'coulisse')
  if ((coul?.stock || 0) < bb.coulisses) al.push({ lvl: 'crit', msg: `Coulisses insuffisantes — stock: ${coul?.stock || 0}, besoin: ${bb.coulisses} barres` })
  const checks = [
    { type: 'flasques', nom: 'Flasques', besoin: ba.flasques },
    { type: 'joues', nom: 'Joues coffre', besoin: ba.joues },
    { type: 'manchon', nom: 'Manchons', besoin: ba.manchons },
    { type: 'attaches', nom: 'Attaches tablier', besoin: ba.attaches },
  ]
  checks.forEach(c => {
    const s = stockAcc.find(a => a.type_acc === c.type)?.stock || 0
    if (s < c.besoin) al.push({ lvl: 'warn', msg: `${c.nom} — stock: ${s}, besoin: ${c.besoin} (manque ${c.besoin - s})` })
  })
  return al
}

function PageLoader() {
  return <div style={{ padding: '40px', textAlign: 'center', color: '#888780' }}>Chargement…</div>
}
