import { useState } from 'react'
import { IconeChevron } from '../components/Icones'
import { formaterMontant } from '../domain/argent'
import { depensesParCategorie } from '../domain/budget'
import type { Devise } from '../domain/types'
import { useBudget } from '../hooks/budget'
import { useCategories } from '../hooks/donnees'

/**
 * Accueil : dépenses de la quinzaine en cours par catégorie principale (toutes les dépenses du compte du budget
 * et de sa carte). Toucher une catégorie affiche le détail par sous-catégorie.
 */
export function DepensesQuinzaine({ devise }: { devise: Devise }) {
  const { ctx, etat } = useBudget()
  const categories = useCategories()
  const [ouverte, setOuverte] = useState<string | null | undefined>(undefined)
  if (!ctx || !categories || etat.etat !== 'actif') return null
  const { bornes } = etat
  const lignes = depensesParCategorie(ctx.operations, ctx.budget, bornes.debut, bornes.fin).filter((l) => l.montant > 0)
  if (lignes.length === 0) return null
  const cats = new Map(categories.map((c) => [c.id, c]))
  const total = lignes.reduce((s, l) => s + l.montant, 0)

  const sousCategories = (categorieId: string | null) => {
    const m = new Map<string | null, number>()
    for (const op of ctx.operations) {
      if (op.type !== 'depense' || !ctx.budget.has(op.compteId) || op.date < bornes.debut || op.date > bornes.fin) continue
      if ((op.categorieId ?? null) !== categorieId) continue
      const k = op.sousCategorieId ?? null
      m.set(k, (m.get(k) ?? 0) + op.montant)
    }
    return [...m.entries()].sort((a, b) => b[1] - a[1])
  }

  return (
    <section className="overflow-hidden rounded-carte bg-white shadow-carte" aria-label="Dépenses de la quinzaine par catégorie">
      <div className="flex items-baseline justify-between px-4 pb-1 pt-3">
        <h3 className="text-[17px] font-semibold text-encre">Dépenses par catégorie</h3>
        <span className="text-[14px] font-semibold text-encre-douce">{formaterMontant(total, devise)}</span>
      </div>
      <div className="divide-y divide-trait">
        {lignes.map((l) => {
          const c = l.categorieId ? cats.get(l.categorieId) : undefined
          const deplie = ouverte === l.categorieId
          return (
            <div key={l.categorieId ?? 'aucune'}>
              <button type="button" aria-expanded={deplie} onClick={() => setOuverte(deplie ? undefined : l.categorieId)}
                className="flex min-h-[52px] w-full items-center gap-3 px-4 py-2 text-left active:bg-fond">
                <span className="text-[20px]" aria-hidden="true">{c?.icone ?? '❓'}</span>
                <span className="min-w-0 flex-1">
                  <span className="block truncate text-[16px] text-encre">{c?.nom ?? 'Sans catégorie'}</span>
                  <span className="mt-1 block h-1.5 overflow-hidden rounded-full bg-bleu-pale">
                    <span className="block h-full rounded-full bg-bleu" style={{ width: `${Math.round(l.part * 100)}%` }} />
                  </span>
                </span>
                <span className="text-right">
                  <span className="block text-[16px] font-semibold text-encre">{formaterMontant(l.montant, devise)}</span>
                  <span className="block text-[12px] text-encre-pale">{Math.round(l.part * 100)} %</span>
                </span>
                <IconeChevron taille={16} className={`text-encre-pale transition-transform ${deplie ? 'rotate-90' : ''}`} />
              </button>
              {deplie && (
                <div className="bg-fond px-4 py-2">
                  {sousCategories(l.categorieId).map(([id, montant]) => (
                    <p key={id ?? 'aucune'} className="flex min-h-[34px] items-center justify-between pl-8 text-[15px]">
                      <span className="text-encre-douce">{id ? cats.get(id)?.nom ?? 'Autre' : 'Sans sous-catégorie'}</span>
                      <span className="font-semibold text-encre">{formaterMontant(montant, devise)}</span>
                    </p>
                  ))}
                </div>
              )}
            </div>
          )
        })}
      </div>
    </section>
  )
}
