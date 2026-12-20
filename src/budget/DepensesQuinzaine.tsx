import { useState } from 'react'
import { formaterMontant } from '../domain/argent'
import { depensesParCategorie } from '../domain/budget'
import { assombrir, placerBulles } from '../domain/bulles'
import type { Devise } from '../domain/types'
import { useBudget } from '../hooks/budget'
import { useCategories } from '../hooks/donnees'

const LARGEUR = 326 // largeur utile de la carte sur iPhone (390 − marges)
const MAX_BULLES = 8 // au-delà : une bulle « Autres »
const AUTRES = '__autres'

interface LigneBulle { id: string; nom: string; icone?: string; couleur: string; montant: number; categorieIds: (string | null)[] }

/**
 * Accueil : dépenses de la quinzaine en cours par catégorie, en bulles dont la taille suit le montant.
 * Toucher une bulle affiche son détail par sous-catégorie (la plus grosse est ouverte par défaut).
 */
export function DepensesQuinzaine({ devise }: { devise: Devise }) {
  const { ctx, etat } = useBudget()
  const categories = useCategories()
  const [choisie, setChoisie] = useState<string | undefined>(undefined)
  if (!ctx || !categories || etat.etat !== 'actif') return null
  const { bornes } = etat
  const lignes = depensesParCategorie(ctx.operations, ctx.budget, bornes.debut, bornes.fin).filter((l) => l.montant > 0)
  if (lignes.length === 0) return null
  const cats = new Map(categories.map((c) => [c.id, c]))
  const total = lignes.reduce((s, l) => s + l.montant, 0)

  const versBulle = (l: (typeof lignes)[number]): LigneBulle => {
    const c = l.categorieId ? cats.get(l.categorieId) : undefined
    return { id: l.categorieId ?? 'aucune', nom: c?.nom ?? 'Sans catégorie', icone: c?.icone, couleur: c?.couleur ?? '#8A93A3', montant: l.montant, categorieIds: [l.categorieId] }
  }
  const items: LigneBulle[] = lignes.length > MAX_BULLES
    ? [...lignes.slice(0, MAX_BULLES - 1).map(versBulle), {
        id: AUTRES, nom: 'Autres', couleur: '#8A93A3',
        montant: lignes.slice(MAX_BULLES - 1).reduce((s, l) => s + l.montant, 0),
        categorieIds: lignes.slice(MAX_BULLES - 1).map((l) => l.categorieId),
      }]
    : lignes.map(versBulle)
  const { bulles, hauteur } = placerBulles(items.map((i) => i.montant), LARGEUR)
  const active = items.find((i) => i.id === choisie) ?? items[0]

  // détail : sous-catégories de la catégorie choisie (ou catégories regroupées dans « Autres »)
  const detail: [string, number][] = (() => {
    const m = new Map<string, number>()
    for (const op of ctx.operations) {
      if (op.type !== 'depense' || !ctx.budget.has(op.compteId) || op.date < bornes.debut || op.date > bornes.fin) continue
      if (!active.categorieIds.includes(op.categorieId ?? null)) continue
      const nom = active.id === AUTRES
        ? (op.categorieId ? cats.get(op.categorieId)?.nom ?? 'Autre' : 'Sans catégorie')
        : (op.sousCategorieId ? cats.get(op.sousCategorieId)?.nom ?? 'Autre' : 'Sans sous-catégorie')
      m.set(nom, (m.get(nom) ?? 0) + op.montant)
    }
    return [...m.entries()].sort((a, b) => b[1] - a[1])
  })()
  const fonceActive = assombrir(active.couleur, 0.45)

  return (
    <section className="rounded-carte bg-white p-4 shadow-carte" aria-label="Dépenses de la quinzaine par catégorie">
      <div className="flex items-baseline justify-between">
        <h3 className="text-[17px] font-semibold text-encre">Dépenses par catégorie</h3>
        <span className="text-[14px] text-encre-douce">{formaterMontant(total, devise)}</span>
      </div>
      <div className="relative mx-auto mt-3" style={{ width: LARGEUR, maxWidth: '100%', height: Math.ceil(hauteur) }}>
        {items.map((it, i) => {
          const b = bulles[i]
          const selection = it.id === active.id
          const fonce = assombrir(it.couleur, 0.45)
          return (
            <button key={it.id} type="button" aria-pressed={selection}
              aria-label={`${it.nom} : ${formaterMontant(it.montant, devise)}`}
              onClick={() => setChoisie(it.id)}
              className="absolute flex flex-col items-center justify-center rounded-full text-center transition-transform active:scale-95"
              style={{
                left: b.x - b.r, top: b.y - b.r, width: b.r * 2, height: b.r * 2,
                background: `${it.couleur}2E`, color: fonce,
                boxShadow: selection ? `0 0 0 3px ${it.couleur}` : undefined,
              }}>
              {b.r >= 34 && <span className="max-w-[85%] truncate font-semibold leading-tight" style={{ fontSize: Math.min(15, Math.max(11, b.r / 4.4)) }}>{it.nom}</span>}
              <span className="font-bold leading-tight" style={{ fontSize: Math.min(22, Math.max(11, b.r / 3.1)) }}>
                {formaterMontant(it.montant, devise, { sansDecimales: true })}
              </span>
            </button>
          )
        })}
      </div>
      <div className="mt-3 rounded-[14px] bg-fond px-3 py-2.5">
        <p className="flex justify-between text-[15px] font-semibold" style={{ color: fonceActive }}>
          <span>{active.icone ? `${active.icone} ` : ''}{active.nom} · détail</span><span>{formaterMontant(active.montant, devise)}</span>
        </p>
        {detail.map(([nom, montant]) => (
          <p key={nom} className="mt-1 flex justify-between text-[14px]">
            <span className="text-encre-douce">{nom}</span><span className="font-semibold text-encre">{formaterMontant(montant, devise)}</span>
          </p>
        ))}
      </div>
      <p className="mt-2 text-center text-[12px] text-encre-pale">La taille de chaque bulle suit le montant. Touche une bulle pour le détail.</p>
    </section>
  )
}
