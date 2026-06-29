import { useState } from 'react'
import { useVolets, useParams } from '../hooks/useData'
import { getOptimisationComplete, getBesoinsAccessoires, getPiecesParVoletFromParams, getCouleurVolet } from '../lib/optimisation'
import { useAuth } from '../hooks/useAuth'
import { FichePDF } from './FichePDF'
import { supabase } from '../lib/supabase'

const C = { primary: '#00aea3', primaryDark: '#008f85', primaryLight: '#e6f7f6', primaryBorder: '#99ddd9', black: '#1a1a18', gray700: '#444441', gray500: '#888780', gray300: '#c3c2b7', gray100: '#f0ede8', gray50: '#fafaf8', white: '#ffffff', warn: '#854F0B', warnBg: '#faeeda', warnBorder: '#FAC775' }

const STATUTS = ['À fabriquer', 'En cours', 'Terminé']
const STATUT_STYLES = {
  'À fabriquer': { bg: C.warnBg,      color: C.warn,        border: C.warnBorder },
  'En cours':    { bg: C.primaryLight, color: C.primaryDark, border: C.primaryBorder },
  'Terminé':     { bg: '#eaf3de',      color: '#3B6D11',     border: '#c0dd97' },
}

export default function DossiersPage() {
  const { volets, loading } = useVolets()
  const { params } = useParams()
  const { isAdmin } = useAuth()
  const [ouvert, setOuvert] = useState(null)
  const [impression, setImpression] = useState(null)

  if (loading || !params) return <div style={{ padding: '40px', textAlign: 'center', color: C.gray500 }}>Chargement…</div>

  // Grouper par client
  const dossiersMap = {}
  volets.forEach(v => {
    if (!dossiersMap[v.ref_client]) dossiersMap[v.ref_client] = { ref: v.ref_client, volets: [], statut: v.statut || 'À fabriquer' }
    dossiersMap[v.ref_client].volets.push(v)
    if (v.statut === 'En cours' && dossiersMap[v.ref_client].statut === 'À fabriquer') dossiersMap[v.ref_client].statut = 'En cours'
    if (v.statut === 'Terminé') dossiersMap[v.ref_client].statut = 'Terminé'
  })
  const dossiers = Object.values(dossiersMap)

  async function changerStatut(ref, statut) {
    for (const v of volets.filter(v => v.ref_client === ref))
      await supabase.from('volets').update({ statut }).eq('id', v.id)
    window.location.reload()
  }

  function imprimer(dossier) {
    setImpression(dossier)
    setTimeout(() => {
      window.print()
      setTimeout(() => setImpression(null), 1000)
    }, 200)
  }

  return (
    <div>
      {/* Zone impression - masquée à l'écran, visible à l'impression */}
      {impression && (
        <div className="print-only" style={{ display: 'none' }}>
          <FichePDF dossier={impression} params={params} />
        </div>
      )}

      <div className="no-print">
        <div style={{ marginBottom: '24px', display: 'flex', justifyContent: 'space-between', alignItems: 'flex-end', flexWrap: 'wrap', gap: '12px' }}>
          <div>
            <h1 style={{ fontSize: '22px', fontWeight: 700, color: C.black }}>Dossiers clients</h1>
            <p style={{ fontSize: '13px', color: C.gray500, marginTop: '2px' }}>
              {dossiers.length} dossier{dossiers.length !== 1 ? 's' : ''} · {volets.length} ligne{volets.length !== 1 ? 's' : ''} de volets
            </p>
          </div>
          {/* Légende statuts */}
          <div style={{ display: 'flex', gap: '8px', flexWrap: 'wrap' }}>
            {STATUTS.map(s => {
              const st = STATUT_STYLES[s]
              const nb = dossiers.filter(d => d.statut === s).length
              return (
                <div key={s} style={{ padding: '5px 12px', borderRadius: '20px', fontSize: '11px', fontWeight: 600, background: st.bg, color: st.color, border: `1px solid ${st.border}` }}>
                  {s} ({nb})
                </div>
              )
            })}
          </div>
        </div>

        {dossiers.length === 0 ? (
          <div style={{ background: C.white, border: `1px solid ${C.gray300}`, borderRadius: '12px', padding: '40px', textAlign: 'center', color: C.gray500 }}>
            Aucun dossier. <a href="/volets" style={{ color: C.primary }}>Ajoutez des volets →</a>
          </div>
        ) : dossiers.map(dossier => (
          <DossierCard key={dossier.ref} dossier={dossier} params={params} isAdmin={isAdmin}
            ouvert={ouvert === dossier.ref}
            onToggle={() => setOuvert(ouvert === dossier.ref ? null : dossier.ref)}
            onStatut={s => changerStatut(dossier.ref, s)}
            onImprimer={() => imprimer(dossier)} />
        ))}
      </div>

      <style>{`
        @media print {
          .no-print { display: none !important; }
          .print-only { display: block !important; }
        }
      `}</style>
    </div>
  )
}

function DossierCard({ dossier, params, isAdmin, ouvert, onToggle, onStatut, onImprimer }) {
  const longBarre = params?.long_barre || 6000
  const pv = getPiecesParVoletFromParams(params)
  const opt = getOptimisationComplete(dossier.volets, longBarre)
  const totaux = getBesoinsAccessoires(dossier.volets, pv)
  const st = STATUT_STYLES[dossier.statut] || STATUT_STYLES['À fabriquer']
  const totalBarresLames = opt.lames.length + opt.lamesFinales.length

  return (
    <div style={{ marginBottom: '10px' }}>
      {/* En-tête cliquable */}
      <div onClick={onToggle} style={{
        background: C.white, border: `1.5px solid ${ouvert ? C.primary : C.gray300}`,
        borderRadius: ouvert ? '12px 12px 0 0' : '12px', padding: '14px 18px',
        cursor: 'pointer', display: 'flex', alignItems: 'center', justifyContent: 'space-between',
        flexWrap: 'wrap', gap: '10px', transition: 'border-color .15s',
      }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: '14px' }}>
          <div style={{ width: '42px', height: '42px', borderRadius: '50%', background: C.primaryLight, border: `2px solid ${C.primaryBorder}`, display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: '16px', fontWeight: 700, color: C.primary, flexShrink: 0 }}>
            {dossier.ref[0]?.toUpperCase()}
          </div>
          <div>
            <div style={{ fontSize: '16px', fontWeight: 700, color: C.black }}>{dossier.ref}</div>
            <div style={{ fontSize: '12px', color: C.gray500, marginTop: '1px' }}>
              {dossier.volets.length} ligne{dossier.volets.length > 1 ? 's' : ''} · {totaux.qtyTotal} volet{totaux.qtyTotal > 1 ? 's' : ''} · {totaux.lameTotal} lames · {totalBarresLames} barre{totalBarresLames !== 1 ? 's' : ''} nécessaire{totalBarresLames !== 1 ? 's' : ''}
            </div>
          </div>
        </div>
        <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
          <span style={{ fontSize: '11px', padding: '4px 12px', borderRadius: '20px', fontWeight: 700, background: st.bg, color: st.color, border: `1px solid ${st.border}` }}>
            {dossier.statut}
          </span>
          <span style={{ color: C.gray500, fontSize: '12px', fontWeight: 600 }}>{ouvert ? '▲' : '▼'}</span>
        </div>
      </div>

      {/* Corps du dossier */}
      {ouvert && (
        <div style={{ background: '#fafaf8', border: `1.5px solid ${C.primary}`, borderTop: 'none', borderRadius: '0 0 12px 12px', padding: '18px' }}>

          {/* Barre d'actions */}
          <div style={{ display: 'flex', gap: '8px', marginBottom: '18px', flexWrap: 'wrap', alignItems: 'center', paddingBottom: '14px', borderBottom: `1px solid ${C.gray100}` }}>
            {isAdmin && (
              <div style={{ display: 'flex', gap: '6px', flexWrap: 'wrap' }}>
                {STATUTS.map(s => (
                  <button key={s} onClick={() => onStatut(s)} style={{
                    padding: '6px 14px', borderRadius: '20px', border: `1px solid ${STATUT_STYLES[s].border}`,
                    background: dossier.statut === s ? STATUT_STYLES[s].bg : 'transparent',
                    color: STATUT_STYLES[s].color, cursor: 'pointer', fontSize: '12px', fontWeight: 700, fontFamily: 'inherit',
                  }}>{s}</button>
                ))}
              </div>
            )}
            <button onClick={onImprimer} style={{ marginLeft: 'auto', padding: '7px 16px', borderRadius: '8px', border: `1px solid ${C.primary}`, background: C.primary, color: '#fff', cursor: 'pointer', fontSize: '12px', fontWeight: 700, fontFamily: 'inherit', display: 'flex', alignItems: 'center', gap: '6px' }}>
              🖨️ Imprimer fiche atelier
            </button>
          </div>

          {/* Tableau volets */}
          <Section titre="🪟 Volets à fabriquer">
            <div style={{ overflowX: 'auto' }}>
              <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: '12px' }}>
                <thead>
                  <tr style={{ background: C.black }}>
                    {['N°', 'L. baie', 'H. baie', 'Qté', 'Couleur', 'Motorisation', 'Coffre', 'L. lame', 'L. coffre', 'H. coulisse', 'Nb lames', 'Lame finale', 'Total'].map(h => (
                      <th key={h} style={{ padding: '8px 10px', textAlign: 'left', fontSize: '10px', color: '#fff', whiteSpace: 'nowrap', textTransform: 'uppercase', letterSpacing: '.3px', fontWeight: 700 }}>{h}</th>
                    ))}
                  </tr>
                </thead>
                <tbody>
                  {dossier.volets.map((v, i) => (
                    <tr key={v.id} style={{ background: i % 2 === 0 ? C.white : C.gray50 }}>
                      <td style={{ padding: '8px 10px', fontWeight: 700, color: C.primary }}>{i + 1}</td>
                      <td style={{ padding: '8px 10px' }}>{v.largeur} mm</td>
                      <td style={{ padding: '8px 10px' }}>{v.hauteur} mm</td>
                      <td style={{ padding: '8px 10px', fontWeight: 700, textAlign: 'center' }}>{v.qty}</td>
                      <td style={{ padding: '8px 10px' }}>{v.couleur === 'blanc' ? 'Blanc' : 'Anthracite 7016'}</td>
                      <td style={{ padding: '8px 10px', fontSize: '11px', color: C.gray500 }}>{v.motorisation}</td>
                      <td style={{ padding: '8px 10px', textAlign: 'center' }}>{v.coffre} mm</td>
                      <td style={{ padding: '8px 10px', fontFamily: 'monospace', fontWeight: 700, color: C.primary }}>{v.largeur_lame} mm</td>
                      <td style={{ padding: '8px 10px', fontFamily: 'monospace' }}>{v.largeur_coffre} mm</td>
                      <td style={{ padding: '8px 10px', fontFamily: 'monospace' }}>{v.haut_coulisse} mm</td>
                      <td style={{ padding: '8px 10px', textAlign: 'center', fontWeight: 600 }}>{v.nb_lames - 1}</td>
                      <td style={{ padding: '8px 10px', textAlign: 'center', fontWeight: 700, color: C.warn }}>× {v.qty}</td>
                      <td style={{ padding: '8px 10px', textAlign: 'center', fontWeight: 700 }}>{v.lame_total}</td>
                    </tr>
                  ))}
                  <tr style={{ background: C.black, color: '#fff', fontWeight: 700 }}>
                    <td colSpan={3} style={{ padding: '7px 10px', fontSize: '10px', color: '#aaa' }}>TOTAUX</td>
                    <td style={{ padding: '7px 10px', textAlign: 'center' }}>{totaux.qtyTotal}</td>
                    <td colSpan={6}></td>
                    <td style={{ padding: '7px 10px', textAlign: 'center' }}>{totaux.lameTotal - totaux.lamesFinales}</td>
                    <td style={{ padding: '7px 10px', textAlign: 'center', color: '#FAC775' }}>{totaux.lamesFinales}</td>
                    <td style={{ padding: '7px 10px', textAlign: 'center' }}>{totaux.lameTotal}</td>
                  </tr>
                </tbody>
              </table>
            </div>
          </Section>

          {/* Plan de débit */}
          <Section titre={`✂️ Plan de débit — ${totalBarresLames} barre${totalBarresLames !== 1 ? 's' : ''} lames`}>
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(300px, 1fr))', gap: '10px' }}>
              {[
                { label: 'Lames courantes', barres: opt.lames, accent: C.primary },
                { label: 'Lames finales ⚠️ (+2 bouchons)', barres: opt.lamesFinales, accent: C.warn },
                { label: 'Coffres supérieurs', barres: opt.coffresSup, accent: C.black },
                { label: 'Coffres inférieurs', barres: opt.coffresInf, accent: C.gray700 },
                { label: 'Coulisses', barres: opt.coulisses, accent: '#534AB7' },
              ].filter(s => s.barres.length > 0).map(sec => (
                <DebitSection key={sec.label} sec={sec} dossier={dossier} longBarre={longBarre} />
              ))}
            </div>
          </Section>

          {/* Accessoires par volet */}
          <Section titre="🔩 Accessoires par volet">
            <div style={{ overflowX: 'auto' }}>
              <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: '12px' }}>
                <thead>
                  <tr style={{ background: C.black }}>
                    {['N°', 'Réf.', 'Qté', 'Flasques', 'Joues coffre', 'Moteur', 'Manchon', 'Attaches', 'Tulipages', 'Bouchons ⚠️'].map(h => (
                      <th key={h} style={{ padding: '8px 10px', textAlign: h === 'Réf.' ? 'left' : 'center', fontSize: '10px', color: h.includes('⚠️') ? '#FAC775' : '#fff', whiteSpace: 'nowrap', textTransform: 'uppercase', letterSpacing: '.3px', fontWeight: 700 }}>{h}</th>
                    ))}
                  </tr>
                </thead>
                <tbody>
                  {dossier.volets.map((v, i) => {
                    const q = v.qty || 1
                    return (
                      <tr key={v.id} style={{ background: i % 2 === 0 ? C.white : C.gray50 }}>
                        <td style={{ padding: '7px 10px', fontWeight: 700, color: C.primary, textAlign: 'center' }}>{i + 1}</td>
                        <td style={{ padding: '7px 10px', fontWeight: 600 }}>{v.ref_client} — {v.largeur}×{v.hauteur}mm</td>
                        <td style={{ padding: '7px 10px', textAlign: 'center', fontWeight: 700 }}>{q}</td>
                        <td style={{ padding: '7px 10px', textAlign: 'center' }}>{pv.flasques * q}</td>
                        <td style={{ padding: '7px 10px', textAlign: 'center' }}>{pv.joues_coffre * q}</td>
                        <td style={{ padding: '7px 10px', textAlign: 'center', fontWeight: 600, color: C.primary }}>{pv.moteur * q}</td>
                        <td style={{ padding: '7px 10px', textAlign: 'center' }}>{pv.manchon * q}</td>
                        <td style={{ padding: '7px 10px', textAlign: 'center' }}>{pv.attaches * q}</td>
                        <td style={{ padding: '7px 10px', textAlign: 'center' }}>{pv.tulipages * q}</td>
                        <td style={{ padding: '7px 10px', textAlign: 'center', fontWeight: 700, color: C.warn }}>{pv.bouchons * q}</td>
                      </tr>
                    )
                  })}
                  <tr style={{ background: C.black, color: '#fff', fontWeight: 700 }}>
                    <td colSpan={2} style={{ padding: '7px 10px', fontSize: '10px', color: '#aaa' }}>TOTAUX DOSSIER</td>
                    <td style={{ padding: '7px 10px', textAlign: 'center' }}>{totaux.qtyTotal}</td>
                    <td style={{ padding: '7px 10px', textAlign: 'center' }}>{totaux.flasques}</td>
                    <td style={{ padding: '7px 10px', textAlign: 'center' }}>{totaux.joues}</td>
                    <td style={{ padding: '7px 10px', textAlign: 'center' }}>{totaux.moteurs}</td>
                    <td style={{ padding: '7px 10px', textAlign: 'center' }}>{totaux.manchons}</td>
                    <td style={{ padding: '7px 10px', textAlign: 'center' }}>{totaux.attaches}</td>
                    <td style={{ padding: '7px 10px', textAlign: 'center' }}>{totaux.tulipages}</td>
                    <td style={{ padding: '7px 10px', textAlign: 'center', color: '#FAC775' }}>{totaux.bouchons}</td>
                  </tr>
                </tbody>
              </table>
            </div>
          </Section>

          {/* Accessoires récap global */}
          <Section titre="🔧 Récapitulatif global accessoires et moteurs">
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(120px, 1fr))', gap: '8px' }}>
              {[
                { label: 'Moteurs', val: totaux.moteurs, icon: '⚡', hl: false },
                { label: 'Flasques', val: totaux.flasques, icon: '🔩', hl: false },
                { label: 'Joues coffre', val: totaux.joues, icon: '🔩', hl: false },
                { label: 'Manchons', val: totaux.manchons, icon: '🔧', hl: false },
                { label: 'Attaches tablier', val: totaux.attaches, icon: '📎', hl: false },
                { label: 'Tulipages', val: totaux.tulipages, icon: '🔧', hl: false },
                { label: 'Bouchons lame finale', val: totaux.bouchons, icon: '🔒', hl: true },
                { label: 'Coulisses (pièces)', val: dossier.volets.reduce((s, v) => s + (v.nb_coulisses || 2) * v.qty, 0), icon: '📏', hl: false },
              ].map(item => (
                <div key={item.label} style={{ background: item.hl ? C.warnBg : C.white, border: `1px solid ${item.hl ? C.warnBorder : C.gray300}`, borderRadius: '8px', padding: '10px 12px', borderTop: `3px solid ${item.hl ? C.warn : C.primary}` }}>
                  <div style={{ fontSize: '10px', color: item.hl ? C.warn : C.gray500, marginBottom: '3px', fontWeight: 600 }}>{item.icon} {item.label}</div>
                  <div style={{ fontSize: '22px', fontWeight: 700, color: item.hl ? C.warn : C.black }}>{item.val}</div>
                </div>
              ))}
            </div>
          </Section>
        </div>
      )}
    </div>
  )
}

function Section({ titre, children }) {
  return (
    <div style={{ marginBottom: '16px' }}>
      <div style={{ fontSize: '12px', fontWeight: 700, color: '#00aea3', marginBottom: '8px', paddingBottom: '6px', borderBottom: '2px solid #00aea3', textTransform: 'uppercase', letterSpacing: '.4px' }}>{titre}</div>
      {children}
    </div>
  )
}

function DebitSection({ sec, dossier, longBarre }) {
  return (
    <div style={{ background: '#fff', border: '1px solid #e5e3dc', borderRadius: '8px', overflow: 'hidden' }}>
      <div style={{ background: sec.accent, color: '#fff', padding: '7px 12px', fontSize: '11px', fontWeight: 700, display: 'flex', justifyContent: 'space-between' }}>
        <span>{sec.label}</span>
        <span>{sec.barres.length} barre{sec.barres.length !== 1 ? 's' : ''}</span>
      </div>
      <div style={{ padding: '10px 12px' }}>
        {sec.barres.map((barre, bi) => (
          <div key={bi} style={{ marginBottom: '8px' }}>
            <div style={{ fontSize: '10px', color: '#888780', marginBottom: '3px', display: 'flex', justifyContent: 'space-between' }}>
              <span style={{ fontWeight: 700 }}>Barre {bi + 1}</span>
              <span style={{ color: barre.restant < 300 ? '#3B6D11' : '#854F0B', fontWeight: 600 }}>Chute : {barre.restant} mm</span>
            </div>
            <div style={{ display: 'flex', height: '24px', borderRadius: '4px', overflow: 'hidden', border: '1px solid #d3d1c7' }}>
              {barre.segments.map((seg, si) => {
                const pct = (seg.longueur / longBarre * 100).toFixed(2)
                const vi = dossier.volets.findIndex(v => v.id === seg.voletId)
                const bg = seg.estLameFinale ? '#854F0B' : getCouleurVolet(vi)
                return (
                  <div key={si} title={`${seg.estLameFinale ? '⚠️ LAME FINALE — ' : ''}V${vi + 1} · ${seg.longueur}mm`} style={{ width: `${pct}%`, background: bg, display: 'flex', alignItems: 'center', justifyContent: 'center', color: '#fff', fontSize: '9px', fontWeight: 700, overflow: 'hidden', minWidth: '2px' }}>
                    {seg.longueur > 500 ? seg.longueur : ''}
                  </div>
                )
              })}
              {barre.restant > 0 && (
                <div style={{ flex: 1, background: '#f1efe8', borderLeft: '1px solid #d3d1c7', display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: '9px', color: '#888780' }}>
                  {barre.restant > 400 ? `${barre.restant}mm` : ''}
                </div>
              )}
            </div>
            <div style={{ display: 'flex', flexWrap: 'wrap', gap: '3px', marginTop: '3px' }}>
              {barre.segments.map((seg, si) => {
                const vi = dossier.volets.findIndex(v => v.id === seg.voletId)
                const bg = seg.estLameFinale ? '#854F0B' : getCouleurVolet(vi)
                return (
                  <span key={si} style={{ fontSize: '9px', padding: '1px 5px', borderRadius: '3px', background: bg + '20', color: bg, border: `1px solid ${bg}44`, fontWeight: seg.estLameFinale ? 700 : 400 }}>
                    {seg.estLameFinale ? '⚠️ ' : ''}V{vi + 1} · {seg.longueur}mm
                  </span>
                )
              })}
            </div>
          </div>
        ))}
      </div>
    </div>
  )
}
