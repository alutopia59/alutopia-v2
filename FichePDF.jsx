// Fiche PDF imprimable par dossier - style bon de travail
import { getOptimisationComplete, getBesoinsAccessoires, getPiecesParVoletFromParams, getCouleurVolet } from './optimisation'

const C = { primary: '#00aea3', black: '#1a1a18', gray: '#444441', lightGray: '#f5f5f3', border: '#d0d0cc' }

export function FichePDF({ dossier, params }) {
  if (!dossier || !params) return null
  const longBarre = params.long_barre || 6000
  const pv = getPiecesParVoletFromParams(params)
  const opt = getOptimisationComplete(dossier.volets, longBarre)
  const totaux = getBesoinsAccessoires(dossier.volets, pv)
  const today = new Date().toLocaleDateString('fr-FR')

  return (
    <div style={{ fontFamily: 'Arial, sans-serif', fontSize: '11px', color: C.black, background: '#fff', padding: '20mm', maxWidth: '210mm', margin: '0 auto' }}>

      {/* En-tête */}
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: '16px', paddingBottom: '12px', borderBottom: `3px solid ${C.primary}` }}>
        <div>
          <div style={{ fontSize: '22px', fontWeight: 700, color: C.primary, letterSpacing: '-0.5px' }}>ALU'TOPIA</div>
          <div style={{ fontSize: '10px', color: C.gray, marginTop: '2px' }}>GESTION DE FABRICATION — VOLETS ROULANTS</div>
        </div>
        <div style={{ textAlign: 'right' }}>
          <div style={{ fontSize: '14px', fontWeight: 700, color: C.black }}>FICHE DE FABRICATION</div>
          <div style={{ fontSize: '10px', color: C.gray, marginTop: '2px' }}>Date : {today}</div>
        </div>
      </div>

      {/* Info dossier */}
      <div style={{ display: 'flex', gap: '16px', marginBottom: '16px' }}>
        <InfoBox label="CLIENT" value={dossier.ref} primary />
        <InfoBox label="NB VOLETS" value={`${dossier.volets.length} ligne${dossier.volets.length > 1 ? 's' : ''} / ${totaux.qtyTotal} unité${totaux.qtyTotal > 1 ? 's' : ''}`} />
        <InfoBox label="LAMES TOTAL" value={`${totaux.lameTotal} dont ${totaux.lamesFinales} finales`} />
        <InfoBox label="STATUT" value={dossier.statut} />
      </div>

      {/* Tableau volets */}
      <SectionTitle>VOLETS À FABRIQUER</SectionTitle>
      <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: '10px', marginBottom: '16px' }}>
        <thead>
          <tr style={{ background: C.black, color: '#fff' }}>
            {['N°', 'Larg. baie', 'Haut. baie', 'Qté', 'Couleur', 'Motorisation', 'Coffre', 'L. lame', 'L. coffre', 'H. coulisse', 'Nb lames', 'Lame finale', 'Total lames'].map(h => (
              <th key={h} style={{ padding: '5px 7px', textAlign: 'left', fontWeight: 700, fontSize: '9px', whiteSpace: 'nowrap' }}>{h}</th>
            ))}
          </tr>
        </thead>
        <tbody>
          {dossier.volets.map((v, i) => (
            <tr key={v.id} style={{ background: i % 2 === 0 ? '#fff' : C.lightGray }}>
              <td style={{ padding: '5px 7px', fontWeight: 700, color: C.primary }}>{i + 1}</td>
              <td style={{ padding: '5px 7px' }}>{v.largeur} mm</td>
              <td style={{ padding: '5px 7px' }}>{v.hauteur} mm</td>
              <td style={{ padding: '5px 7px', fontWeight: 700, textAlign: 'center' }}>{v.qty}</td>
              <td style={{ padding: '5px 7px' }}>{v.couleur === 'blanc' ? 'Blanc' : 'Anthracite'}</td>
              <td style={{ padding: '5px 7px', fontSize: '9px' }}>{v.motorisation}</td>
              <td style={{ padding: '5px 7px', textAlign: 'center' }}>{v.coffre}</td>
              <td style={{ padding: '5px 7px', fontWeight: 700, color: C.primary }}>{v.largeur_lame}</td>
              <td style={{ padding: '5px 7px' }}>{v.largeur_coffre}</td>
              <td style={{ padding: '5px 7px' }}>{v.haut_coulisse}</td>
              <td style={{ padding: '5px 7px', textAlign: 'center' }}>{v.nb_lames - 1}</td>
              <td style={{ padding: '5px 7px', textAlign: 'center', fontWeight: 700, color: '#854F0B' }}>× {v.qty}</td>
              <td style={{ padding: '5px 7px', textAlign: 'center', fontWeight: 700 }}>{v.lame_total}</td>
            </tr>
          ))}
          <tr style={{ background: C.black, color: '#fff', fontWeight: 700 }}>
            <td colSpan={3} style={{ padding: '5px 7px', fontSize: '9px' }}>TOTAUX</td>
            <td style={{ padding: '5px 7px', textAlign: 'center' }}>{totaux.qtyTotal}</td>
            <td colSpan={6}></td>
            <td style={{ padding: '5px 7px', textAlign: 'center' }}>{totaux.lameTotal - totaux.lamesFinales}</td>
            <td style={{ padding: '5px 7px', textAlign: 'center', color: '#FAC775' }}>{totaux.lamesFinales}</td>
            <td style={{ padding: '5px 7px', textAlign: 'center' }}>{totaux.lameTotal}</td>
          </tr>
        </tbody>
      </table>

      {/* Plan de débit */}
      <SectionTitle>PLAN DE DÉBIT — BARRES {longBarre}mm</SectionTitle>
      <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '10px', marginBottom: '16px' }}>
        {[
          { label: 'LAMES COURANTES', barres: opt.lames, accent: C.primary },
          { label: 'LAMES FINALES ⚠️ (+2 bouchons)', barres: opt.lamesFinales, accent: '#854F0B' },
          { label: 'COFFRES SUPÉRIEURS', barres: opt.coffresSup, accent: C.black },
          { label: 'COFFRES INFÉRIEURS', barres: opt.coffresInf, accent: C.black },
          { label: 'COULISSES', barres: opt.coulisses, accent: '#534AB7' },
        ].filter(s => s.barres.length > 0).map(sec => (
          <div key={sec.label} style={{ border: `1px solid ${C.border}`, borderRadius: '6px', overflow: 'hidden' }}>
            <div style={{ background: sec.accent, color: '#fff', padding: '4px 8px', fontSize: '9px', fontWeight: 700, display: 'flex', justifyContent: 'space-between' }}>
              <span>{sec.label}</span>
              <span>{sec.barres.length} barre{sec.barres.length !== 1 ? 's' : ''}</span>
            </div>
            <div style={{ padding: '6px 8px' }}>
              {sec.barres.map((barre, bi) => (
                <div key={bi} style={{ marginBottom: '5px' }}>
                  <div style={{ fontSize: '8px', color: C.gray, marginBottom: '2px', display: 'flex', justifyContent: 'space-between' }}>
                    <span style={{ fontWeight: 700 }}>Barre {bi + 1}</span>
                    <span>Chute : {barre.restant} mm</span>
                  </div>
                  <div style={{ display: 'flex', height: '14px', borderRadius: '2px', overflow: 'hidden', border: `1px solid ${C.border}` }}>
                    {barre.segments.map((seg, si) => {
                      const pct = (seg.longueur / longBarre * 100).toFixed(2)
                      const vi = dossier.volets.findIndex(v => v.id === seg.voletId)
                      const bg = seg.estLameFinale ? '#854F0B' : getCouleurVolet(vi)
                      return (
                        <div key={si} title={`${seg.longueur}mm`} style={{ width: `${pct}%`, background: bg, display: 'flex', alignItems: 'center', justifyContent: 'center', color: '#fff', fontSize: '7px', fontWeight: 700, overflow: 'hidden', minWidth: '1px' }}>
                          {seg.longueur > 600 ? seg.longueur : ''}
                        </div>
                      )
                    })}
                    {barre.restant > 0 && (
                      <div style={{ flex: 1, background: C.lightGray, borderLeft: `1px solid ${C.border}` }} />
                    )}
                  </div>
                  <div style={{ fontSize: '7px', color: C.gray, marginTop: '1px' }}>
                    {barre.segments.map((seg, si) => {
                      const vi = dossier.volets.findIndex(v => v.id === seg.voletId)
                      return `V${vi + 1}:${seg.longueur}mm${seg.estLameFinale ? '★' : ''}`
                    }).join(' | ')}
                  </div>
                </div>
              ))}
            </div>
          </div>
        ))}
      </div>

      {/* Accessoires par volet */}
      <SectionTitle>ACCESSOIRES PAR VOLET</SectionTitle>
      <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: '9px', marginBottom: '16px' }}>
        <thead>
          <tr style={{ background: C.black, color: '#fff' }}>
            {['N°', 'Référence / Dimensions', 'Qté', 'Flasques', 'Joues coffre', 'Moteur', 'Manchon', 'Attaches', 'Tulipages', 'Bouchons ⚠️'].map(h => (
              <th key={h} style={{ padding: '5px 7px', textAlign: h === 'Référence / Dimensions' ? 'left' : 'center', fontWeight: 700, fontSize: '8px', whiteSpace: 'nowrap', color: h.includes('⚠️') ? '#FAC775' : '#fff' }}>{h}</th>
            ))}
          </tr>
        </thead>
        <tbody>
          {dossier.volets.map((v, i) => {
            const q = v.qty || 1
            return (
              <tr key={v.id} style={{ background: i % 2 === 0 ? '#fff' : C.lightGray }}>
                <td style={{ padding: '5px 7px', fontWeight: 700, color: C.primary, textAlign: 'center' }}>{i + 1}</td>
                <td style={{ padding: '5px 7px', fontWeight: 600 }}>{v.ref_client} — {v.largeur}×{v.hauteur}mm</td>
                <td style={{ padding: '5px 7px', textAlign: 'center', fontWeight: 700 }}>{q}</td>
                <td style={{ padding: '5px 7px', textAlign: 'center' }}>{pv.flasques * q}</td>
                <td style={{ padding: '5px 7px', textAlign: 'center' }}>{pv.joues_coffre * q}</td>
                <td style={{ padding: '5px 7px', textAlign: 'center', fontWeight: 700, color: C.primary }}>{pv.moteur * q}</td>
                <td style={{ padding: '5px 7px', textAlign: 'center' }}>{pv.manchon * q}</td>
                <td style={{ padding: '5px 7px', textAlign: 'center' }}>{pv.attaches * q}</td>
                <td style={{ padding: '5px 7px', textAlign: 'center' }}>{pv.tulipages * q}</td>
                <td style={{ padding: '5px 7px', textAlign: 'center', fontWeight: 700, color: '#854F0B' }}>{pv.bouchons * q}</td>
              </tr>
            )
          })}
          <tr style={{ background: C.black, color: '#fff', fontWeight: 700 }}>
            <td colSpan={2} style={{ padding: '5px 7px', fontSize: '8px', color: '#aaa' }}>TOTAUX</td>
            <td style={{ padding: '5px 7px', textAlign: 'center' }}>{totaux.qtyTotal}</td>
            <td style={{ padding: '5px 7px', textAlign: 'center' }}>{totaux.flasques}</td>
            <td style={{ padding: '5px 7px', textAlign: 'center' }}>{totaux.joues}</td>
            <td style={{ padding: '5px 7px', textAlign: 'center' }}>{totaux.moteurs}</td>
            <td style={{ padding: '5px 7px', textAlign: 'center' }}>{totaux.manchons}</td>
            <td style={{ padding: '5px 7px', textAlign: 'center' }}>{totaux.attaches}</td>
            <td style={{ padding: '5px 7px', textAlign: 'center' }}>{totaux.tulipages}</td>
            <td style={{ padding: '5px 7px', textAlign: 'center', color: '#FAC775' }}>{totaux.bouchons}</td>
          </tr>
        </tbody>
      </table>

      {/* Accessoires récap global */}
      <SectionTitle>RÉCAPITULATIF ACCESSOIRES ET MOTEURS</SectionTitle>
      <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: '10px', marginBottom: '16px' }}>
        <tbody>
          <tr>
            {[
              ['Moteurs', totaux.moteurs],
              ['Flasques', totaux.flasques],
              ['Joues coffre', totaux.joues],
              ['Manchons', totaux.manchons],
              ['Attaches tablier', totaux.attaches],
              ['Tulipages', totaux.tulipages],
              ['Bouchons lame finale ⚠️', totaux.bouchons],
              ['Coulisses (pièces)', dossier.volets.reduce((s, v) => s + (v.nb_coulisses || 2) * v.qty, 0)],
            ].map(([label, val]) => (
              <td key={label} style={{ border: `1px solid ${C.border}`, padding: '6px 8px', textAlign: 'center', width: '12.5%' }}>
                <div style={{ fontSize: '8px', color: C.gray, marginBottom: '3px', textTransform: 'uppercase', fontWeight: 700 }}>{label}</div>
                <div style={{ fontSize: '18px', fontWeight: 700, color: label.includes('⚠️') ? '#854F0B' : C.primary }}>{val}</div>
              </td>
            ))}
          </tr>
        </tbody>
      </table>

      {/* Signature */}
      <div style={{ display: 'flex', gap: '20px', marginTop: '20px', paddingTop: '12px', borderTop: `1px solid ${C.border}` }}>
        {['Préparé par', 'Vérifié par', 'Bon pour fabrication'].map(label => (
          <div key={label} style={{ flex: 1, border: `1px solid ${C.border}`, borderRadius: '4px', padding: '8px', minHeight: '50px' }}>
            <div style={{ fontSize: '8px', fontWeight: 700, color: C.gray, textTransform: 'uppercase' }}>{label}</div>
          </div>
        ))}
      </div>

      {/* Footer */}
      <div style={{ marginTop: '12px', textAlign: 'center', fontSize: '8px', color: C.gray }}>
        Alu'Topia — {today} — Document généré automatiquement — ★ = Lame finale (2 bouchons requis)
      </div>
    </div>
  )
}

function SectionTitle({ children }) {
  return (
    <div style={{ fontSize: '10px', fontWeight: 700, color: '#00aea3', textTransform: 'uppercase', letterSpacing: '.5px', marginBottom: '6px', paddingBottom: '4px', borderBottom: '1px solid #00aea3', display: 'flex', alignItems: 'center', gap: '6px' }}>
      {children}
    </div>
  )
}

function InfoBox({ label, value, primary = false }) {
  return (
    <div style={{ flex: 1, border: `1px solid ${primary ? '#00aea3' : '#d0d0cc'}`, borderRadius: '6px', padding: '8px 10px', background: primary ? '#e6f7f6' : '#fafaf8' }}>
      <div style={{ fontSize: '8px', fontWeight: 700, color: primary ? '#00aea3' : '#888780', textTransform: 'uppercase', letterSpacing: '.4px', marginBottom: '3px' }}>{label}</div>
      <div style={{ fontSize: '13px', fontWeight: 700, color: primary ? '#008f85' : '#1a1a18' }}>{value}</div>
    </div>
  )
}
