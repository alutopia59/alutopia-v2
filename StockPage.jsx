import { useState } from 'react'
import { useVolets, useParams, useStock } from '../hooks/useData'
import { calculerDimensionsVolet, getCouleurVolet, getPiecesParVoletFromParams } from '../lib/optimisation'
import { Card, CardTitle, Button, Input, Select, Alert, Badge, ColorDot } from '../components/UI'

const COLS = [
  { key: 'flasques',    label: 'Flasques',          accKey: 'flasques' },
  { key: 'joues',       label: 'Joues coffre',       accKey: 'joues' },
  { key: 'moteurs',     label: 'Moteur',             accKey: null },
  { key: 'manchons',    label: 'Manchon extensible', accKey: 'manchon' },
  { key: 'attaches',    label: 'Attaches tablier',   accKey: 'attaches' },
  { key: 'tulipages',   label: 'Tulipages',          accKey: 'tulipages' },
  { key: 'bouchons',    label: 'Bouchons lame fin.', accKey: 'bouchons', warn: true },
]

function getAcc(pv, qty) {
  return {
    flasques:  (pv.flasques     || 2) * qty,
    joues:     (pv.joues_coffre || 2) * qty,
    moteurs:   (pv.moteur       || 1) * qty,
    manchons:  (pv.manchon      || 1) * qty,
    attaches:  (pv.attaches     || 3) * qty,
    tulipages: (pv.tulipages    || 2) * qty,
    bouchons:  (pv.bouchons     || 2) * qty,
  }
}

export default function VoletsPage() {
  const { volets, addVolet, deleteVolet } = useVolets()
  const { params } = useParams()
  const { stockAcc, stockMoteurs } = useStock()
  const [form, setForm] = useState({ ref: '', largeur: '', hauteur: '', qty: 1, couleur: 'blanc', motorisation: 'solaire-gaposa', coffre: '137' })
  const [calcResult, setCalcResult] = useState(null)
  const [error, setError] = useState('')
  const [saving, setSaving] = useState(false)

  const pv = getPiecesParVoletFromParams(params)

  function setF(k, v) { setForm(f => ({ ...f, [k]: v })); setCalcResult(null) }

  function calculer() {
    if (!form.largeur || !form.hauteur) { setError('Saisir la largeur et la hauteur.'); return }
    setError('')
    const dims = calculerDimensionsVolet(+form.largeur, +form.hauteur, form.coffre, params)
    const nbParBarre = Math.floor(params.long_barre / dims.largeur_lame)
    const chuteLame = params.long_barre - (nbParBarre * dims.largeur_lame)
    setCalcResult({ ...dims, nbParBarre, chuteLame, qty: +form.qty })
  }

  async function ajouter() {
    if (!form.largeur || !form.hauteur) { setError('Saisir la largeur et la hauteur.'); return }
    setSaving(true); setError('')
    try {
      const dims = calculerDimensionsVolet(+form.largeur, +form.hauteur, form.coffre, params)
      await addVolet({
        ref_client: form.ref || 'Client',
        largeur: +form.largeur, hauteur: +form.hauteur, qty: +form.qty,
        couleur: form.couleur, motorisation: form.motorisation, coffre: form.coffre,
        nb_lames: dims.nb_lames, lame_total: dims.nb_lames * (+form.qty),
        largeur_lame: dims.largeur_lame, largeur_coffre: dims.largeur_coffre,
        haut_coulisse: dims.haut_coulisse, nb_coulisses: dims.nb_coulisses,
      })
      setForm({ ref: '', largeur: '', hauteur: '', qty: 1, couleur: 'blanc', motorisation: 'solaire-gaposa', coffre: '137' })
      setCalcResult(null)
    } catch (e) { setError(e.message) }
    finally { setSaving(false) }
  }

  // Totaux accessoires sur tous les volets
  const totaux = volets.reduce((acc, v) => {
    const a = getAcc(pv, v.qty || 1)
    Object.keys(a).forEach(k => acc[k] = (acc[k] || 0) + a[k])
    return acc
  }, {})

  // Stock réel depuis stockAcc + stockMoteurs
  const stockReel = {
    flasques:  stockAcc.find(a => a.type_acc === 'flasques')?.stock || 0,
    joues:     stockAcc.find(a => a.type_acc === 'joues')?.stock || 0,
    moteurs:   stockMoteurs.reduce((s, m) => s + (m.stock || 0), 0),
    manchons:  stockAcc.find(a => a.type_acc === 'manchon')?.stock || 0,
    attaches:  stockAcc.find(a => a.type_acc === 'attaches')?.stock || 0,
    tulipages: stockAcc.find(a => a.type_acc === 'tulipages')?.stock || 0,
    bouchons:  stockAcc.find(a => a.type_acc === 'bouchons')?.stock || 0,
  }

  const stockPrev = {}
  COLS.forEach(c => { stockPrev[c.key] = (stockReel[c.key] || 0) - (totaux[c.key] || 0) })

  const tdBase = { padding: '7px 10px', textAlign: 'center', fontSize: '12px', borderBottom: '1px solid #f0ede8' }
  const thBase = { padding: '7px 8px', fontSize: '10px', fontWeight: 700, textTransform: 'uppercase', letterSpacing: '.3px', textAlign: 'center', background: '#1a1a18', color: '#fff', whiteSpace: 'nowrap' }

  return (
    <div>
      <div style={{ marginBottom: '20px' }}>
        <h1 style={{ fontSize: '22px', fontWeight: 700 }}>Saisie des volets</h1>
        <p style={{ fontSize: '13px', color: '#888780', marginTop: '2px' }}>Ajoutez les volets à fabriquer — dimensions et accessoires calculés automatiquement</p>
      </div>

      {/* Formulaire */}
      <Card>
        <CardTitle icon="📐">Nouveau volet</CardTitle>
        {error && <Alert variant="crit">⚠️ {error}</Alert>}
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(140px, 1fr))', gap: '10px', marginBottom: '12px' }}>
          <Input label="Référence client" value={form.ref} onChange={e => setF('ref', e.target.value)} placeholder="ex: M. Martin" />
          <Input label="Largeur baie (mm)" type="number" value={form.largeur} onChange={e => setF('largeur', e.target.value)} placeholder="1200" />
          <Input label="Hauteur baie (mm)" type="number" value={form.hauteur} onChange={e => setF('hauteur', e.target.value)} placeholder="1400" />
          <Input label="Quantité" type="number" value={form.qty} onChange={e => setF('qty', e.target.value)} min="1" />
        </div>
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(160px, 1fr))', gap: '10px', marginBottom: '14px' }}>
          <Select label="Couleur" value={form.couleur} onChange={e => setF('couleur', e.target.value)}>
            <option value="blanc">Blanc</option>
            <option value="anthracite">Gris anthracite 7016</option>
          </Select>
          <Select label="Motorisation" value={form.motorisation} onChange={e => setF('motorisation', e.target.value)}>
            <option value="solaire-gaposa">Solaire Gaposa 868MHz</option>
            <option value="solaire-somfy">Solaire Somfy io</option>
            <option value="radio-gaposa">Radio Gaposa 868MHz</option>
            <option value="radio-somfy">Radio Somfy io</option>
          </Select>
          <Select label="Coffre" value={form.coffre} onChange={e => setF('coffre', e.target.value)}>
            <option value="137">Coffre 137mm</option>
            <option value="165">Coffre 165mm</option>
          </Select>
        </div>

        {calcResult && (
          <div style={{ background: '#fafaf8', border: '1px solid #e5e3dc', borderRadius: '8px', padding: '12px', marginBottom: '14px' }}>
            <div style={{ fontSize: '11px', fontWeight: 600, color: '#888780', textTransform: 'uppercase', letterSpacing: '.4px', marginBottom: '8px' }}>Dimensions calculées</div>
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(130px, 1fr))', gap: '8px' }}>
              {[
                ['Largeur lame', `${calcResult.largeur_lame} mm`],
                ['Lames / barre', `${calcResult.nbParBarre} pcs — chute ${calcResult.chuteLame} mm`],
                ['Nb lames / volet', calcResult.nb_lames],
                ['Lames total ×' + calcResult.qty, calcResult.nb_lames * calcResult.qty],
                ['Largeur coffre', `${calcResult.largeur_coffre} mm`],
                ['Haut. coulisse', `${calcResult.haut_coulisse} mm`],
                ['Nb coulisses', calcResult.nb_coulisses * calcResult.qty],
              ].map(([l, v]) => (
                <div key={l} style={{ background: '#fff', padding: '8px 10px', borderRadius: '6px', border: '1px solid #e5e3dc' }}>
                  <div style={{ fontSize: '10px', color: '#888780', marginBottom: '2px' }}>{l}</div>
                  <div style={{ fontSize: '13px', fontWeight: 600 }}>{v}</div>
                </div>
              ))}
            </div>
          </div>
        )}

        <div style={{ display: 'flex', gap: '8px', flexWrap: 'wrap' }}>
          <Button onClick={calculer}>🔢 Calculer</Button>
          <Button variant="primary" onClick={ajouter} disabled={saving}>{saving ? '…' : '✓ Ajouter à la fabrication'}</Button>
        </div>
      </Card>

      {/* Tableau récapitulatif style Excel */}
      <Card>
        <CardTitle icon="📋">Récapitulatif fabrication — {volets.length} volet{volets.length !== 1 ? 's' : ''}</CardTitle>
        {volets.length === 0 ? (
          <p style={{ color: '#888780', fontSize: '13px' }}>Aucun volet saisi.</p>
        ) : (
          <div style={{ overflowX: 'auto' }}>
            <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: '12px' }}>
              <thead>
                <tr>
                  <th style={{ ...thBase, textAlign: 'left' }}>Réf. client</th>
                  <th style={thBase}>L. baie</th>
                  <th style={thBase}>H. baie</th>
                  <th style={thBase}>Qté</th>
                  <th style={thBase}>Coffre</th>
                  <th style={thBase}>L. lame</th>
                  <th style={thBase}>Nb lames</th>
                  <th style={thBase}>Total lames</th>
                  {COLS.map(c => (
                    <th key={c.key} style={{ ...thBase, color: c.warn ? '#FAC775' : '#fff' }}>{c.label}</th>
                  ))}
                  <th style={thBase}>Action</th>
                </tr>
              </thead>
              <tbody>
                {volets.map((v, vi) => {
                  const a = getAcc(pv, v.qty || 1)
                  return (
                    <tr key={v.id} style={{ background: vi % 2 === 0 ? '#fff' : '#fafaf8' }}>
                      <td style={{ ...tdBase, textAlign: 'left' }}>
                        <div style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
                          <span style={{ width: '10px', height: '10px', borderRadius: '2px', background: getCouleurVolet(vi), flexShrink: 0 }} />
                          <strong>{v.ref_client}</strong>
                        </div>
                      </td>
                      <td style={tdBase}>{v.largeur}</td>
                      <td style={tdBase}>{v.hauteur}</td>
                      <td style={{ ...tdBase, fontWeight: 700 }}>{v.qty}</td>
                      <td style={tdBase}>{v.coffre} mm</td>
                      <td style={{ ...tdBase, fontWeight: 700, color: '#00aea3' }}>{v.largeur_lame}</td>
                      <td style={tdBase}>{v.nb_lames - 1} + 1 fin.</td>
                      <td style={{ ...tdBase, fontWeight: 700 }}>{v.lame_total}</td>
                      {COLS.map(c => (
                        <td key={c.key} style={{ ...tdBase, fontWeight: 600, color: c.warn ? '#854F0B' : '#1a1a18' }}>{a[c.key]}</td>
                      ))}
                      <td style={tdBase}>
                        <Button size="sm" variant="danger" onClick={() => confirm('Supprimer ?') && deleteVolet(v.id)}>🗑</Button>
                      </td>
                    </tr>
                  )
                })}

                {/* Ligne TOTAL */}
                <tr style={{ background: '#1a1a18', color: '#fff', fontWeight: 700 }}>
                  <td colSpan={3} style={{ padding: '8px 10px', fontSize: '11px', color: '#aaa', textTransform: 'uppercase', letterSpacing: '.3px' }}>Total nécessaire</td>
                  <td style={{ padding: '8px 10px', textAlign: 'center', fontWeight: 700 }}>{volets.reduce((s, v) => s + (v.qty || 1), 0)}</td>
                  <td></td>
                  <td></td>
                  <td></td>
                  <td style={{ padding: '8px 10px', textAlign: 'center', fontWeight: 700 }}>{volets.reduce((s, v) => s + (v.lame_total || 0), 0)}</td>
                  {COLS.map(c => (
                    <td key={c.key} style={{ padding: '8px 10px', textAlign: 'center', fontWeight: 700, color: c.warn ? '#FAC775' : '#fff' }}>{totaux[c.key] || 0}</td>
                  ))}
                  <td></td>
                </tr>

                {/* Ligne STOCK RÉEL */}
                <tr style={{ background: '#e6f7f6', fontWeight: 600 }}>
                  <td colSpan={8} style={{ padding: '7px 10px', fontSize: '11px', color: '#00aea3', fontWeight: 700, textTransform: 'uppercase', letterSpacing: '.3px' }}>Stock actuel</td>
                  {COLS.map(c => (
                    <td key={c.key} style={{ padding: '7px 10px', textAlign: 'center', fontWeight: 700, color: '#008f85' }}>{stockReel[c.key] || 0}</td>
                  ))}
                  <td></td>
                </tr>

                {/* Ligne STOCK PRÉVISIONNEL */}
                <tr style={{ background: '#fff', fontWeight: 700 }}>
                  <td colSpan={8} style={{ padding: '7px 10px', fontSize: '11px', color: '#444441', fontWeight: 700, textTransform: 'uppercase', letterSpacing: '.3px' }}>Stock prévisionnel</td>
                  {COLS.map(c => {
                    const val = stockPrev[c.key]
                    const rupture = val < 1
                    return (
                      <td key={c.key} style={{
                        padding: '7px 10px', textAlign: 'center', fontWeight: 700,
                        background: rupture ? '#fcebeb' : '#eaf3de',
                        color: rupture ? '#A32D2D' : '#3B6D11',
                        border: rupture ? '2px solid #F7C1C1' : '2px solid #c0dd97',
                      }}>{val}</td>
                    )
                  })}
                  <td></td>
                </tr>
              </tbody>
            </table>
          </div>
        )}
      </Card>
    </div>
  )
}
