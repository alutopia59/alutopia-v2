import { useState } from 'react'
import { useStock, useHistorique } from '../hooks/useData'
import { Card, CardTitle, Button, Alert, Table, Tr, Td, Spinner } from '../components/UI'

const ANTHROPIC_KEY = import.meta.env.VITE_ANTHROPIC_API_KEY

// Mapping complet des références fournisseurs
const REF_MAP = `
CORRESPONDANCES RÉFÉRENCES FOURNISSEURS → TYPES INTERNES :

ALUPROF BELGIUM (profilés aluminium) :
- 09.20PA39.01 / PA39/102 BLANC → lame, couleur: blanc
- 09.20PA39.07 / PA39/102 ANTHRACITE / GRIS → lame, couleur: anthracite
- 09.DS6113.20 / SK/G/137/02 / COFFRE 45° 137 PART SUP BLANC → coffre137-sup, couleur: blanc
- 09.DS6513.20 / SK45/D/137/02 / COFF 45° 137 PART INF BLANC → coffre137-inf, couleur: blanc
- 09.DS6116.20 / SK/G/165/02 / COFFRE 45° 165 PART SUP BLANC → coffre165-sup, couleur: blanc
- 09.DS6516.20 / SK45/D/165/02 / COFF 45° 165 PART INF BLANC → coffre165-inf, couleur: blanc
- 09.1103B1.20 / PP53/SC/02 / COULISSE RENOV+BROSSE BLANC → coulisse, couleur: blanc
- 09.1103B1.07 / COULISSE RENOV ANTHRACITE → coulisse, couleur: anthracite
Toutes en mètres linéaires, barres de 6m → diviser par 6 pour obtenir nb barres

GAPOSA FRANCE (motorisation) :
- XQBPVX101210 / Kit Solaire XQ DC40 10Nm 12tr ELE 868MHz → kit-solaire-gaposa
- XQBPVX201210 / Kit Solaire XQ DC40 20Nm → kit-solaire-gaposa
- XQ4EX914 / XQ40 9Nm 14tr 230V → moteur-radio-gaposa
- AXOS4 / Tube Octo D40mm S40 → tube-octo-s40
- QCTX01M / Tx QUADRO LINE MURAL 1Ch 868MHz → transmetteur-gaposa
- AXPR4 / SUPPORT RAPIDE S40 → support-s40

SOMFY (motorisation) :
- 1246728 / Kit remplacement RS100 io 10/17 → kit-somfy-io
- 1246729 / Kit remplacement RS100 io 20/17 → kit-somfy-io
- 1246731 / Kit motorisation RS100 solar io 10/12 → kit-solaire-somfy
- 1246732 / Kit motorisation RS100 solar io 20/12 → kit-solaire-somfy
- 1870594 / TaHoma switch → tahoma-switch

ZURFLÜH-FELLER (accessoires) :
- A141CA / TUBE ZF54 → tube-zf54
- H875D / H875E / VERROU CLICKSUR → attaches
- H892K / H892L / ATTACHE RIGIDE → attaches
- L422A / JOUE ALU 137 BLANC → joues, couleur: blanc
- L422BA / JOUE ALU 137 GRIS → joues, couleur: anthracite
- L424A / JOUE ALU 165 BLANC → joues, couleur: blanc
- L424BA / JOUE ALU 165 GRIS → joues, couleur: anthracite
- L432A / L434A / FLASQUE GUIDAGE → flasques
- L440A / L440D / L440C / TULIPE ALURENO → tulipages
- K370CA / K370C20 / SUPPORT MOTEUR → support-moteur
`

const SEUILS_ALERTE = {
  lame: 10,
  'coffre137-sup': 5, 'coffre137-inf': 5,
  'coffre165-sup': 5, 'coffre165-inf': 5,
  coulisse: 10,
  'kit-solaire-gaposa': 3, 'moteur-radio-gaposa': 3, 'kit-solaire-somfy': 3,
  flasques: 10, joues: 5, attaches: 20, tulipages: 10,
}

const FOURNISSEURS_CONTACT = {
  aluprof: { nom: 'Aluprof Belgium', email: 'ria.deletter@aluprof.eu', tel: '+32 52 25 81 29' },
  gaposa: { nom: 'Gaposa France', email: 'commercial@gaposa.fr', tel: '' },
  somfy: { nom: 'Somfy', email: 'commandes@somfy.com', tel: '' },
  zf: { nom: 'Zurflüh-Feller', email: 'STD@zurfluh-feller.com', tel: '+33 3 81 99 33 00' },
}

export default function ImportPage() {
  const { stockBarres, stockAcc, stockMoteurs, appliquerReception } = useStock()
  const { historique, addReception } = useHistorique()
  const [fournisseur, setFournisseur] = useState('aluprof')
  const [texte, setTexte] = useState('')
  const [loading, setLoading] = useState(false)
  const [result, setResult] = useState(null)
  const [error, setError] = useState('')
  const [emailDraft, setEmailDraft] = useState(null)

  async function analyser() {
    if (!texte.trim()) return
    setLoading(true); setError(''); setResult(null)

    const prompt = `Tu es un assistant de gestion de stock pour Alu'Topia, fabricant de volets roulants rénovation.
Analyse ce document fournisseur et extrait les articles reçus.

${REF_MAP}

Réponds UNIQUEMENT en JSON valide sans aucun texte avant ou après :
{"fournisseur":"...","numero_doc":"...","date":"JJ/MM/AAAA","montant_total":"...","articles":[{"piece":"...","libelle":"...","quantite":0,"unite":"m ou unité","couleur":"blanc ou anthracite ou autre"}]}

Pour les profilés Aluprof en mètres : convertis en barres de 6m (divise par 6, arrondi au plancher).
Document : ${texte}`

    try {
      const r = await fetch('https://api.anthropic.com/v1/messages', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', 'x-api-key': ANTHROPIC_KEY, 'anthropic-version': '2023-06-01' },
        body: JSON.stringify({ model: 'claude-sonnet-4-6', max_tokens: 1500, messages: [{ role: 'user', content: prompt }] }),
      })
      const d = await r.json()
      const raw = d.content?.find(c => c.type === 'text')?.text || '{}'
      const parsed = JSON.parse(raw.replace(/```json|```/g, '').trim())
      setResult(parsed)
    } catch (e) {
      setError('Erreur d\'analyse : ' + e.message)
    }
    setLoading(false)
  }

  async function appliquer() {
    if (!result?.articles?.length) return
    setLoading(true)
    try {
      await appliquerReception(result.articles)
      await addReception({
        date_reception: result.date || new Date().toLocaleDateString('fr-FR'),
        fournisseur: result.fournisseur || fournisseur,
        numero_doc: result.numero_doc || '—',
        montant_total: result.montant_total || '—',
        articles_json: JSON.stringify(result.articles),
        resume: result.articles.map(a => `${a.libelle} ×${a.quantite}${a.unite}`).join(', '),
      })
      setTexte(''); setResult(null)
    } catch (e) {
      setError('Erreur lors de l\'application : ' + e.message)
    }
    setLoading(false)
  }

  function genererEmailCommande() {
    // Détecter les ruptures de stock
    const ruptures = []
    stockBarres.forEach(b => {
      const seuil = SEUILS_ALERTE[b.type] || 5
      if (b.stock <= seuil) {
        ruptures.push({ type: b.type, nom: b.nom || b.type, stock: b.stock, seuil, fournisseur: b.type.includes('coffre') || b.type.includes('lame') || b.type.includes('coulisse') ? 'aluprof' : 'autre' })
      }
    })
    stockAcc.forEach(a => {
      const seuil = SEUILS_ALERTE[a.type_acc] || 10
      if (a.stock <= seuil) {
        ruptures.push({ type: a.type_acc, nom: a.nom || a.type_acc, stock: a.stock, seuil, fournisseur: 'zf' })
      }
    })
    stockMoteurs.forEach(m => {
      if (m.stock <= 2) {
        ruptures.push({ type: m.type_moteur, nom: m.marque + ' ' + m.modele, stock: m.stock, seuil: 2, fournisseur: m.marque?.toLowerCase().includes('somfy') ? 'somfy' : 'gaposa' })
      }
    })

    if (ruptures.length === 0) {
      setEmailDraft({ aucune: true })
      return
    }

    // Grouper par fournisseur
    const parFournisseur = {}
    ruptures.forEach(r => {
      if (!parFournisseur[r.fournisseur]) parFournisseur[r.fournisseur] = []
      parFournisseur[r.fournisseur].push(r)
    })

    setEmailDraft({ parFournisseur, ruptures })
  }

  return (
    <div>
      <div style={{ marginBottom: '20px' }}>
        <h1 style={{ fontSize: '22px', fontWeight: 700 }}>Import BL / Facture — IA</h1>
        <p style={{ fontSize: '13px', color: '#888780', marginTop: '2px' }}>Collez le texte d'un BL ou facture fournisseur pour mettre à jour le stock automatiquement</p>
      </div>

      {/* Bouton alerte stock + email */}
      <Card>
        <CardTitle icon="📧">Commandes fournisseurs — Alerte stock</CardTitle>
        <p style={{ fontSize: '13px', color: '#5F5E5A', marginBottom: '12px' }}>
          Génère automatiquement les brouillons d'emails de commande pour les articles en rupture ou stock faible.
        </p>
        <Button variant="primary" onClick={genererEmailCommande}>📧 Générer les brouillons de commande</Button>

        {emailDraft?.aucune && (
          <Alert variant="ok" style={{ marginTop: '12px' }}>✅ Tous les stocks sont suffisants — aucune commande nécessaire.</Alert>
        )}

        {emailDraft?.parFournisseur && Object.entries(emailDraft.parFournisseur).map(([fKey, articles]) => {
          const f = FOURNISSEURS_CONTACT[fKey] || { nom: fKey, email: '', tel: '' }
          const lignes = articles.map(a => `  - ${a.nom} : stock actuel ${a.stock} (seuil min. ${a.seuil}) → à commander`).join('\n')
          const sujet = `Commande urgente — Alu'Topia SARL — ${new Date().toLocaleDateString('fr-FR')}`
          const corps = `Bonjour,\n\nNous souhaitons passer commande pour les articles suivants dont le stock est insuffisant :\n\n${lignes}\n\nMerci de nous confirmer la disponibilité et le délai de livraison.\n\nCordialement,\nAlu'Topia SARL\n15 Rue du Guindal\n59630 Bourbourg\nTél : 06 11 32 25 48\nalutopia.hautsdefrance@gmail.com`
          return (
            <div key={fKey} style={{ marginTop: '14px', background: '#faeeda', border: '1px solid #FAC775', borderRadius: '8px', padding: '12px' }}>
              <div style={{ fontWeight: 700, color: '#854F0B', marginBottom: '8px' }}>📧 {f.nom} — {f.email}</div>
              <div style={{ background: '#fff', border: '1px solid #e5e3dc', borderRadius: '6px', padding: '10px', fontSize: '12px', fontFamily: 'monospace', whiteSpace: 'pre-wrap', color: '#1a1a18' }}>
                {`À : ${f.email}\nObjet : ${sujet}\n\n${corps}`}
              </div>
              <Button
                style={{ marginTop: '8px' }}
                onClick={() => {
                  const mailtoUrl = `mailto:${f.email}?subject=${encodeURIComponent(sujet)}&body=${encodeURIComponent(corps)}`
                  window.open(mailtoUrl)
                }}
              >
                ✉️ Ouvrir dans la messagerie
              </Button>
            </div>
          )
        })}
      </Card>

      {/* Import BL */}
      <Card>
        <CardTitle icon="🤖">Analyser un document fournisseur</CardTitle>

        <div style={{ display: 'flex', gap: '8px', marginBottom: '12px', flexWrap: 'wrap' }}>
          {[
            { key: 'aluprof', label: '🏭 Aluprof Belgium' },
            { key: 'gaposa', label: '⚡ Gaposa France' },
            { key: 'somfy', label: '🔵 Somfy' },
            { key: 'zf', label: '🔧 Zurflüh-Feller' },
            { key: 'autre', label: '📄 Autre' },
          ].map(f => (
            <button key={f.key} onClick={() => setFournisseur(f.key)} style={{
              padding: '6px 14px', border: '1px solid', borderRadius: '20px', cursor: 'pointer', fontSize: '12px',
              background: fournisseur === f.key ? '#E6F1FB' : 'transparent',
              borderColor: fournisseur === f.key ? '#B5D4F4' : '#d3d1c7',
              color: fournisseur === f.key ? '#185FA5' : '#5F5E5A', fontWeight: fournisseur === f.key ? 600 : 400,
            }}>
              {f.label}
            </button>
          ))}
        </div>

        <textarea value={texte} onChange={e => setTexte(e.target.value)} rows={8} placeholder="Collez ici le texte du BL ou de la facture..."
          style={{ width: '100%', padding: '10px', border: '1px solid #c3c2b7', borderRadius: '8px', background: '#fff', color: '#1a1a18', fontSize: '13px', fontFamily: 'inherit', resize: 'vertical' }} />

        <div style={{ display: 'flex', gap: '8px', marginTop: '10px', flexWrap: 'wrap', alignItems: 'center' }}>
          <Button variant="primary" onClick={analyser} disabled={loading || !texte.trim()}>
            {loading ? <><Spinner /> Analyse en cours…</> : '🤖 Analyser avec l\'IA'}
          </Button>
        </div>

        {error && <Alert variant="crit" style={{ marginTop: '12px' }}>⚠️ {error}</Alert>}

        {result && (
          <div style={{ marginTop: '16px', background: '#fafaf8', border: '1px solid #e5e3dc', borderRadius: '8px', padding: '14px' }}>
            <div style={{ fontSize: '13px', fontWeight: 600, marginBottom: '10px' }}>
              📋 {result.fournisseur} · {result.numero_doc} · {result.date} · {result.montant_total}
            </div>
            <Table headers={['Article', 'Quantité', 'Unité', 'Couleur', 'Type interne']}>
              {result.articles?.map((art, i) => (
                <Tr key={i}>
                  <Td>{art.libelle}</Td>
                  <Td><strong>{art.quantite}</strong></Td>
                  <Td>{art.unite}</Td>
                  <Td>{art.couleur || '—'}</Td>
                  <Td style={{ fontFamily: 'monospace', fontSize: '11px', color: art.piece === 'autre' ? '#A32D2D' : '#3B6D11' }}>{art.piece}</Td>
                </Tr>
              ))}
            </Table>
            <div style={{ marginTop: '12px', display: 'flex', gap: '8px' }}>
              <Button variant="success" onClick={appliquer} disabled={loading}>
                ✅ Appliquer au stock
              </Button>
              <Button onClick={() => setResult(null)}>Annuler</Button>
            </div>
          </div>
        )}
      </Card>

      {/* Historique */}
      <Card>
        <CardTitle icon="📜">Historique des réceptions</CardTitle>
        {historique.length === 0 ? (
          <p style={{ color: '#888780', fontSize: '13px' }}>Aucune réception enregistrée.</p>
        ) : (
          <Table headers={['Date', 'Fournisseur', 'Document', 'Montant', 'Articles']}>
            {historique.map(h => (
              <Tr key={h.id}>
                <Td style={{ whiteSpace: 'nowrap' }}>{h.date_reception}</Td>
                <Td>{h.fournisseur}</Td>
                <Td style={{ fontFamily: 'monospace', fontSize: '11px' }}>{h.numero_doc}</Td>
                <Td style={{ whiteSpace: 'nowrap' }}>{h.montant_total}</Td>
                <Td style={{ fontSize: '11px', color: '#5F5E5A', maxWidth: '300px' }}>{h.resume}</Td>
              </Tr>
            ))}
          </Table>
        )}
      </Card>
    </div>
  )
}
