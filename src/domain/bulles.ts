/**
 * Accueil : disposition des bulles des dépenses par catégorie (taille selon le montant).
 * Placement glouton : chaque bulle, de la plus grosse à la plus petite, se pose contre une bulle déjà placée,
 * à l'endroit libre le plus proche du centre (légèrement étiré en largeur), puis l'ensemble est recadré
 * et réduit si besoin pour tenir dans la largeur.
 */
export interface Bulle { x: number; y: number; r: number } // centre et rayon, en px

export function placerBulles(montants: number[], largeur: number, rMax = 68, rMin = 24, ecart = 4): { bulles: Bulle[]; hauteur: number } {
  if (montants.length === 0) return { bulles: [], hauteur: 0 }
  const max = Math.max(...montants, 1)
  const rayons = montants.map((m) => Math.max(rMin, rMax * Math.sqrt(Math.max(0, m) / max)))
  const placees: Bulle[] = []
  const chevauche = (x: number, y: number, r: number) => placees.some((b) => Math.hypot(b.x - x, b.y - y) < b.r + r + ecart - 0.01)
  rayons.forEach((r, i) => {
    if (i === 0) { placees.push({ x: 0, y: 0, r }); return }
    let meilleur: Bulle | undefined
    let distMin = Infinity
    for (const b of placees) {
      for (let a = 0; a < 360; a += 10) {
        const rad = (a * Math.PI) / 180
        const x = b.x + Math.cos(rad) * (b.r + r + ecart)
        const y = b.y + Math.sin(rad) * (b.r + r + ecart)
        if (chevauche(x, y, r)) continue
        const d = Math.hypot(x / 1.5, y)
        if (d < distMin) { distMin = d; meilleur = { x, y, r } }
      }
    }
    placees.push(meilleur ?? { x: 0, y: placees.reduce((s, b) => Math.max(s, b.y + b.r), 0) + r + ecart, r })
  })
  const minX = Math.min(...placees.map((b) => b.x - b.r))
  const maxX = Math.max(...placees.map((b) => b.x + b.r))
  const minY = Math.min(...placees.map((b) => b.y - b.r))
  const maxY = Math.max(...placees.map((b) => b.y + b.r))
  const echelle = Math.min(1, largeur / (maxX - minX))
  const decalX = (largeur - (maxX - minX) * echelle) / 2
  const bulles = placees.map((b) => ({ x: decalX + (b.x - minX) * echelle, y: (b.y - minY) * echelle, r: b.r * echelle }))
  return { bulles, hauteur: (maxY - minY) * echelle }
}

/** Couleur plus foncée (texte sur fond pâle de la même couleur). f : part de noir, 0..1. */
export function assombrir(hex: string, f: number): string {
  const m = /^#?([0-9a-f]{6})$/i.exec(hex.trim())
  if (!m) return '#1B2430'
  const n = parseInt(m[1], 16)
  const c = [(n >> 16) & 255, (n >> 8) & 255, n & 255].map((v) => Math.round(v * (1 - f)))
  return `#${c.map((v) => v.toString(16).padStart(2, '0')).join('')}`
}
