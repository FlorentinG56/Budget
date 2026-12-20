import { describe, expect, it } from 'vitest'
import { assombrir, placerBulles } from './bulles'

describe('bulles des dépenses par catégorie', () => {
  it('aucune bulle sans dépense', () => {
    expect(placerBulles([], 326)).toEqual({ bulles: [], hauteur: 0 })
  })
  it('taille selon le montant, sans chevauchement, dans la largeur', () => {
    const { bulles, hauteur } = placerBulles([26000, 18000, 12000, 9500, 4500, 2500, 1500, 800], 326)
    expect(bulles).toHaveLength(8)
    expect(bulles[0].r).toBeGreaterThan(bulles[1].r)
    expect(bulles[7].r).toBeGreaterThan(0)
    for (const b of bulles) {
      expect(b.x - b.r).toBeGreaterThanOrEqual(-0.5)
      expect(b.x + b.r).toBeLessThanOrEqual(326.5)
      expect(b.y - b.r).toBeGreaterThanOrEqual(-0.5)
      expect(b.y + b.r).toBeLessThanOrEqual(hauteur + 0.5)
    }
    for (let i = 0; i < bulles.length; i++)
      for (let j = i + 1; j < bulles.length; j++)
        expect(Math.hypot(bulles[i].x - bulles[j].x, bulles[i].y - bulles[j].y)).toBeGreaterThanOrEqual(bulles[i].r + bulles[j].r - 0.5)
  })
  it('une seule bulle est centrée', () => {
    const { bulles } = placerBulles([5000], 300)
    expect(bulles[0].x).toBeCloseTo(150)
  })
  it('assombrit une couleur', () => {
    expect(assombrir('#FFFFFF', 0.5)).toBe('#808080')
    expect(assombrir('pas une couleur', 0.5)).toBe('#1B2430')
  })
})
