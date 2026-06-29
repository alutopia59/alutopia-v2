import { useState, useEffect, useCallback } from 'react'
import { supabase } from '../lib/supabase'

export function useVolets() {
  const [volets, setVolets] = useState([])
  const [loading, setLoading] = useState(true)

  const fetch = useCallback(async () => {
    const { data } = await supabase.from('volets').select('*').order('created_at', { ascending: true })
    setVolets(data || [])
    setLoading(false)
  }, [])

  useEffect(() => { fetch() }, [fetch])

  async function addVolet(volet) {
    const { data, error } = await supabase.from('volets').insert([volet]).select().single()
    if (error) throw error
    setVolets(prev => [...prev, data])
    return data
  }

  async function deleteVolet(id) {
    const { error } = await supabase.from('volets').delete().eq('id', id)
    if (error) throw error
    setVolets(prev => prev.filter(v => v.id !== id))
  }

  async function updateVolet(id, updates) {
    const { data, error } = await supabase.from('volets').update(updates).eq('id', id).select().single()
    if (error) throw error
    setVolets(prev => prev.map(v => v.id === id ? data : v))
    return data
  }

  return { volets, loading, addVolet, deleteVolet, updateVolet, refresh: fetch }
}

export function useStock() {
  const [stockBarres, setStockBarres] = useState([])
  const [stockAcc, setStockAcc] = useState([])
  const [stockMoteurs, setStockMoteurs] = useState([])
  const [loading, setLoading] = useState(true)

  const fetch = useCallback(async () => {
    const [barres, acc, moteurs] = await Promise.all([
      supabase.from('stock_barres').select('*').order('nom'),
      supabase.from('stock_accessoires').select('*').order('nom'),
      supabase.from('stock_moteurs').select('*').order('marque'),
    ])
    setStockBarres(barres.data || [])
    setStockAcc(acc.data || [])
    setStockMoteurs(moteurs.data || [])
    setLoading(false)
  }, [])

  useEffect(() => { fetch() }, [fetch])

  async function updateBarre(id, qty) {
    const { error } = await supabase.from('stock_barres').update({ stock: qty }).eq('id', id)
    if (error) throw error
    setStockBarres(prev => prev.map(b => b.id === id ? { ...b, stock: qty } : b))
  }

  async function updateAcc(id, qty) {
    const { error } = await supabase.from('stock_accessoires').update({ stock: qty }).eq('id', id)
    if (error) throw error
    setStockAcc(prev => prev.map(a => a.id === id ? { ...a, stock: qty } : a))
  }

  async function updateMoteur(id, qty) {
    const { error } = await supabase.from('stock_moteurs').update({ stock: qty }).eq('id', id)
    if (error) throw error
    setStockMoteurs(prev => prev.map(m => m.id === id ? { ...m, stock: qty } : m))
  }

  async function appliquerReception(articles) {
    // Met à jour le stock en fonction d'une liste d'articles reçus
    for (const art of articles) {
      const q = parseFloat(art.quantite) || 0
      const col = (art.couleur || 'blanc').toLowerCase().includes('ant') ? 'anthracite' : 'blanc'

      if (art.piece === 'lame') {
        const barre = stockBarres.find(b => b.type === 'lame' && b.couleur === col)
        if (barre) await updateBarre(barre.id, barre.stock + Math.floor(q / 6))
      } else if (art.piece === 'coffre137-sup') {
        const barre = stockBarres.find(b => b.type === 'coffre137-sup')
        if (barre) await updateBarre(barre.id, barre.stock + Math.floor(q / 6))
      } else if (art.piece === 'coffre137-inf') {
        const barre = stockBarres.find(b => b.type === 'coffre137-inf')
        if (barre) await updateBarre(barre.id, barre.stock + Math.floor(q / 6))
      } else if (art.piece === 'coffre165-sup') {
        const barre = stockBarres.find(b => b.type === 'coffre165-sup')
        if (barre) await updateBarre(barre.id, barre.stock + Math.floor(q / 6))
      } else if (art.piece === 'coffre165-inf') {
        const barre = stockBarres.find(b => b.type === 'coffre165-inf')
        if (barre) await updateBarre(barre.id, barre.stock + Math.floor(q / 6))
      } else if (art.piece === 'coulisse') {
        const barre = stockBarres.find(b => b.type === 'coulisse')
        if (barre) await updateBarre(barre.id, barre.stock + Math.floor(q / 6))
      } else if (['kit-solaire-gaposa', 'moteur-solaire-gaposa'].includes(art.piece)) {
        const m = stockMoteurs.find(x => x.type_moteur === 'solaire-gaposa')
        if (m) await updateMoteur(m.id, m.stock + q)
      } else if (art.piece === 'moteur-radio-gaposa') {
        const m = stockMoteurs.find(x => x.type_moteur === 'radio-gaposa')
        if (m) await updateMoteur(m.id, m.stock + q)
      } else if (art.piece === 'transmetteur-gaposa') {
        const m = stockMoteurs.find(x => x.type_moteur === 'transmetteur-gaposa')
        if (m) await updateMoteur(m.id, m.stock + q)
      } else if (art.piece === 'support-s40') {
        const a = stockAcc.find(x => x.type_acc === 'support-s40')
        if (a) await updateAcc(a.id, a.stock + q)
      } else if (art.piece === 'tube-octo-s40') {
        const a = stockAcc.find(x => x.type_acc === 'tube-octo-s40')
        if (a) await updateAcc(a.id, a.stock + q)
      }
    }
    await fetch()
  }

  return { stockBarres, stockAcc, stockMoteurs, loading, updateBarre, updateAcc, updateMoteur, appliquerReception, refresh: fetch }
}

export function useParams() {
  const [params, setParams] = useState(null)
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    supabase.from('parametres').select('*').single().then(({ data }) => {
      setParams(data)
      setLoading(false)
    })
  }, [])

  async function updateParams(updates) {
    const { data, error } = await supabase.from('parametres').update(updates).eq('id', params.id).select().single()
    if (error) throw error
    setParams(data)
    return data
  }

  return { params, loading, updateParams }
}

export function useHistorique() {
  const [historique, setHistorique] = useState([])

  useEffect(() => {
    supabase.from('historique_receptions').select('*').order('created_at', { ascending: false }).limit(50)
      .then(({ data }) => setHistorique(data || []))
  }, [])

  async function addReception(reception) {
    const { data, error } = await supabase.from('historique_receptions').insert([reception]).select().single()
    if (error) throw error
    setHistorique(prev => [data, ...prev])
  }

  return { historique, addReception }
}
