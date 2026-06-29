const COULEURS_VOLET = [
  '#378ADD','#1D9E75','#D85A30','#7F77DD',
  '#BA7517','#D4537E','#639922','#E24B4A',
]

export function getCouleurVolet(index) {
  return COULEURS_VOLET[index % COULEURS_VOLET.length]
}

export function optimiserDebit(typeProfilId, volets, longBarre = 6000) {
  const pieces = []

  volets.forEach((v, vi) => {
    let longueur = 0
    let nbPieces = 0
    let estLameFinale = false

    switch (typeProfilId) {
      case 'lame':
        // Lames normales (nb_lames - 1 car la dernière est la lame finale)
        longueur = v.largeur_lame
        nbPieces = Math.max(0, (v.nb_lames - 1)) * v.qty
        break
      case 'lame-finale':
        // 1 lame finale par volet × quantité
        longueur = v.largeur_lame
        nbPieces = v.qty
        estLameFinale = true
        break
      case 'coffre-sup':
      case 'coffre-inf':
        longueur = v.largeur_coffre
        nbPieces = v.qty
        break
      case 'coulisse':
        longueur = v.haut_coulisse
        nbPieces = (v.nb_coulisses || 2) * v.qty
        break
    }

    if (longueur > 0 && nbPieces > 0) {
      for (let i = 0; i < nbPieces; i++) {
        pieces.push({
          longueur,
          voletId: v.id,
          voletRef: v.ref_client,
          voletIdx: vi,
          estLameFinale,
        })
      }
    }
  })

  if (!pieces.length) return []

  pieces.sort((a, b) => b.longueur - a.longueur)

  const tropLong = pieces.find(p => p.longueur > longBarre)
  if (tropLong) {
    throw new Error(`Pièce ${tropLong.longueur}mm dépasse la longueur de barre ${longBarre}mm`)
  }

  const barres = []
  pieces.forEach(piece => {
    let placed = false
    for (const barre of barres) {
      if (barre.restant >= piece.longueur) {
        barre.segments.push({ ...piece })
        barre.restant -= piece.longueur
        placed = true
        break
      }
    }
    if (!placed) {
      barres.push({
        segments: [{ ...piece }],
        restant: longBarre - piece.longueur,
      })
    }
  })

  return barres
}

export function getOptimisationComplete(volets, longBarre = 6000) {
  return {
    lames: optimiserDebit('lame', volets, longBarre),
    lamesFinales: optimiserDebit('lame-finale', volets, longBarre),
    coffresSup: optimiserDebit('coffre-sup', volets, longBarre),
    coffresInf: optimiserDebit('coffre-inf', volets, longBarre),
    coulisses: optimiserDebit('coulisse', volets, longBarre),
  }
}

export function getBarresNecessaires(volets, longBarre = 6000) {
  const opt = getOptimisationComplete(volets, longBarre)
  return {
    lames: opt.lames.length + opt.lamesFinales.length,
    lamesTotales: opt.lames.length,
    lamesFinales: opt.lamesFinales.length,
    coffresSup: opt.coffresSup.length,
    coffresInf: opt.coffresInf.length,
    coulisses: opt.coulisses.length,
  }
}

export function calculerDimensionsVolet(largeur, hauteur, coffre, params) {
  const hauteurCoffre = coffre === '165' ? params.hauteur_coffre_165 : params.hauteur_coffre_137
  const largeurLame = largeur - params.deduction_largeur
  const largeurCoffre = largeur - params.deduction_coffre
  const hauteurDisponible = hauteur - hauteurCoffre
  const nbLames = Math.floor(hauteurDisponible / params.hauteur_lame)
  const hautCoulisse = hauteurDisponible

  return {
    largeur_lame: largeurLame,
    largeur_coffre: largeurCoffre,
    nb_lames: nbLames,
    haut_coulisse: hautCoulisse,
    nb_coulisses: 2,
  }
}

export function getBesoinsAccessoires(volets, piecesParVolet) {
  const totaux = {
    flasques: 0, joues: 0, moteurs: 0, manchons: 0,
    attaches: 0, tulipages: 0, bouchons: 0, qtyTotal: 0,
    lameTotal: 0, lamesFinales: 0,
  }
  volets.forEach(v => {
    const q = v.qty || 1
    totaux.qtyTotal += q
    totaux.lameTotal += v.lame_total || 0
    totaux.lamesFinales += q
    totaux.flasques  += (piecesParVolet.flasques     || 2) * q
    totaux.joues     += (piecesParVolet.joues_coffre || 2) * q
    totaux.moteurs   += (piecesParVolet.moteur       || 1) * q
    totaux.manchons  += (piecesParVolet.manchon      || 1) * q
    totaux.attaches  += (piecesParVolet.attaches     || 3) * q
    totaux.tulipages += (piecesParVolet.tulipages    || 2) * q
    totaux.bouchons  += (piecesParVolet.bouchons     || 2) * q
  })
  return totaux
}

export function getPiecesParVoletFromParams(params) {
  return {
    flasques:    params?.flasques_par_volet  || 2,
    joues_coffre:params?.joues_par_volet     || 2,
    moteur:      params?.moteur_par_volet    || 1,
    manchon:     params?.manchon_par_volet   || 1,
    attaches:    params?.attaches_par_volet  || 3,
    tulipages:   params?.tulipages_par_volet || 2,
    bouchons:    params?.bouchons_par_volet  || 2,
  }
}
