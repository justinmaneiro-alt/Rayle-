# Retour arrière — Cerveau marché

Sauvegarde poussée sur GitHub avant toute modification : tag `sauvegarde-avant-cerveau-marche` et branche `sauvegarde/avant-cerveau-marche` (état de `main` juste avant la mise à jour).

## 1. Annuler la fusion (recommandé : l'historique est conservé)

```powershell
git checkout main
git pull
git log --merges --oneline -5          # repérer le commit « Fusion de maj-cerveau-marche » : HASH_FUSION
git revert -m 1 HASH_FUSION
git push
```

GitHub Pages republie `main` : le site revient à l'état d'avant (le terminal retrouve l'ICT seul, sans note).

## 2. Worker Cloudflare

**Le Worker n'a pas été modifié ni redéployé** par cette mise à jour : toutes les données (COT, FRED) passent par les fichiers publics de la branche `donnees`. Rien à annuler côté Worker.
Version déployée relevée en phase 0 (et toujours en place) : `99331c28-1102-4ba9-bebd-51381c68cb8a`. Au besoin :

```powershell
cd worker
npx.cmd wrangler rollback 99331c28-1102-4ba9-bebd-51381c68cb8a --config <configuration du Worker>
```

(Ne jamais lancer `wrangler` à la racine du dépôt : voir `DEPLOIEMENT.md`.)

## 3. Robot de données

Le robot (`donnees.yml`) écrit en plus `cerveau-cot.json` et `cerveau-fred.json` sur la branche `donnees`. Après un retour arrière, ces deux fichiers deviennent simplement inutilisés (aucune incidence). Pour les retirer : supprimer les deux lignes `ajoute('cerveau-…')` de `outils-donnees/snapshots.mjs`, ou ne rien faire.

## 4. Retour complet au tag de sauvegarde

À n'utiliser que si le point 1 ne suffit pas. **Destructif pour l'historique de `main`** : à ne faire qu'en connaissance de cause.

```powershell
git fetch --tags
git checkout main
git reset --hard sauvegarde-avant-cerveau-marche
git push --force-with-lease origin main
```

Variante sans réécrire l'historique : `git checkout -b retour-cerveau sauvegarde-avant-cerveau-marche` puis ouvrir une demande de fusion vers `main`.
