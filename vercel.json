import { useState, useEffect } from 'react'
import { useParams, useVolets, useStock } from '../hooks/useData'
import { getOptimisationComplete } from '../lib/optimisation'
import { Card, CardTitle, Button, Alert } from '../components/UI'

export default function ParamsPage() {
  const { params, updateParams } = useParams()
  const { volets } = useVolets()
  const { stockBarres, stockAcc, stockMoteurs } = useStock()
  const [form, setForm] = useState(null)
  const [saved, setSaved] = useState(false)
  const [error, setError] = useState('')

  useEffect(() => { if (params) setForm({ ...params }) }, [params])

  if (!form) return <div style={{ padding: '40px', textAlign: 'center', color: '#888780' }}>Chargement…</div>

  function setF(k, v) { setForm(f => ({ ...f, [k]: v })) }

  async function save() {
    setError('')
    try {
      await updateParams(form)
      setSaved(true); setTimeout(() => setSaved(false), 2000)
    } catch (e) { setError(e.message) }
  }

  function exportFab() {
    const rows = [['ID', 'Réf. client', 'Largeur', 'Hauteur', 'Qté', 'Couleur', 'Moteur', 'Coffre', 'Lames/volet', 'Lames total', 'L. lame (mm)', 'L. coffre (mm)', 'H. coulisse (mm)']]
    volets.forEach(v => rows.push([v.id, v.ref_client, v.largeur, v.hauteur, v.qty, v.couleur, v.motorisation, v.coffre, v.nb_lames, v.lame_total, v.largeur_lame, v.largeur_coffre, v.haut_coulisse]))
    dl(rows, 'fabrication_alutopia.csv')
  }

  function exportPlanDebit() {
    const opt = getOptimisationComplete(volets, form.long_barre)
    const rows = [['Profilé', 'N° barre', 'N° pièce', 'Volet réf.', 'Longueur (mm)', 'Chute barre (mm)']]
    const sections = [['Lames', opt.lames], ['Coffres sup.', opt.coffresSup], ['Coffres inf.', opt.coffresInf], ['Coulisses', opt.coulisses]]
    sections.forEach(([label, barres]) => {
      barres.forEach((b, bi) => b.segments.forEach((s, si) => rows.push([label, bi + 1, si + 1, s.voletRef, s.longueur, si === 0 ? b.restant : ''])))
    })
    dl(rows, 'plan_debit_alutopia.csv')
  }

  function exportStock() {
    const rows = [['Pièce', 'Type', 'Référence', 'Couleur', 'Stock', 'Unité']]
    stockBarres.forEach(b => rows.push([b.nom, 'Profilé', b.reference, b.couleur, b.stock, 'barres']))
    stockAcc.forEach(a => rows.push([a.nom, 'Accessoire', '—', '—', a.stock, 'unités']))
    stockMoteurs.forEach(m => rows.push([m.type_moteur_label || m.type_moteur, 'Moteur', m.reference, '—', m.stock, 'unités']))
    dl(rows, 'stock_alutopia.csv')
  }

  function dl(rows, name) {
    const blob = new Blob(['\ufeff' + rows.map(r => r.join(';')).join('\n')], { type: 'text/csv;charset=utf-8' })
    const a = document.createElement('a'); a.href = URL.createObjectURL(blob); a.download = name; a.click()
  }

  const inputStyle = { width: '90px', padding: '6px 8px', border: '1px solid #c3c2b7', borderRadius: '6px', fontSize: '13px', textAlign: 'center' }

  return (
    <div>
      <div style={{ marginBottom: '20px' }}>
        <h1 style={{ fontSize: '22px', fontWeight: 700 }}>Paramètres</h1>
        <p style={{ fontSize: '13px', color: '#888780', marginTop: '2px' }}>Paramètres de fabrication — modifiables par l'administrateur uniquement</p>
      </div>

      {error && <Alert variant="crit">⚠️ {error}</Alert>}
      {saved && <Alert variant="ok">✅ Paramètres sauvegardés</Alert>}

      <Card>
        <CardTitle icon="⚙️">Paramètres de fabrication</CardTitle>
        <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: '13px' }}>
          <thead>
            <tr>
              {['Paramètre', 'Valeur', 'Unité'].map(h => (
                <th key={h} style={{ textAlign: 'left', padding: '7px 10px', fontSize: '11px', color: '#888780', borderBottom: '1px solid #e5e3dc', textTransform: 'uppercase', letterSpacing: '.4px' }}>{h}</th>
              ))}
            </tr>
          </thead>
          <tbody>
            {[
              ['hauteur_lame', 'Hauteur lame', 'mm'],
              ['deduction_largeur', 'Déduction largeur lame', 'mm'],
              ['deduction_coffre', 'Déduction coffre', 'mm'],
              ['hauteur_coffre_137', 'Hauteur coffre 137', 'mm'],
              ['hauteur_coffre_165', 'Hauteur coffre 165', 'mm'],
              ['long_barre', 'Longueur barre matière', 'mm'],
              ['flasques_par_volet', 'Flasques par volet', 'pcs'],
              ['joues_par_volet', 'Joues coffre par volet', 'pcs'],
              ['moteur_par_volet', 'Moteur par volet', 'pcs'],
              ['manchon_par_volet', 'Manchon extensible par volet', 'pcs'],
              ['attaches_par_volet', 'Attaches tablier par volet', 'pcs'],
              ['tulipages_par_volet', 'Tulipages par volet', 'pcs'],
              ['bouchons_par_volet', 'Bouchons lame finale par volet', 'pcs'],
            ].map(([key, label, unit]) => (
              <tr key={key} onMouseEnter={e => e.currentTarget.style.background = '#fafaf8'} onMouseLeave={e => e.currentTarget.style.background = 'transparent'}>
                <td style={{ padding: '8px 10px', borderBottom: '1px solid #f0ede8' }}>{label}</td>
                <td style={{ padding: '8px 10px', borderBottom: '1px solid #f0ede8' }}>
                  <input type="number" value={form[key] || ''} onChange={e => setF(key, +e.target.value)} style={inputStyle} />
                </td>
                <td style={{ padding: '8px 10px', borderBottom: '1px solid #f0ede8', color: '#888780', fontSize: '12px' }}>{unit}</td>
              </tr>
            ))}
          </tbody>
        </table>
        <div style={{ marginTop: '14px' }}>
          <Button variant="primary" onClick={save}>💾 Sauvegarder les paramètres</Button>
        </div>
      </Card>

      <Card>
        <CardTitle icon="📥">Exports CSV</CardTitle>
        <div style={{ display: 'flex', gap: '8px', flexWrap: 'wrap' }}>
          <Button onClick={exportFab}>🪟 Liste de fabrication</Button>
          <Button onClick={exportPlanDebit}>✂️ Plan de débit</Button>
          <Button onClick={exportStock}>📦 État du stock</Button>
        </div>
      </Card>
    </div>
  )
}
