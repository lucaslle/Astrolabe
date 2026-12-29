# Astrolabe

App de bureau pour étudiant, sur Mac et Windows : cours, révisions, tâches, habitudes, budget, notes, santé et objectifs. Tout reste sur l'ordinateur.

**Pour l'installer : [le guide](INSTALLER.md).**

## Développer

Il faut Node 24, Rust et les [outils demandés par Tauri](https://v2.tauri.app/start/prerequisites/).

```bash
npm ci
npm run tauri dev
```

Les tests : `npm test` pour les règles, `cargo test --workspace` dans `src-tauri` pour le stockage.

- `src/logic` : les règles, sans interface
- `src/data` : le modèle de données et ses migrations
- `src/screens` et `src/ui` : l'interface
- `src-tauri` : la fenêtre, le fichier de données et les mises à jour

## Publier une version

1. Écris les nouveautés dans `NOUVEAUTES.md`, à la place des précédentes, puis fais un commit.
2. Change le numéro et crée le tag : `npm version 1.0.0`
3. Envoie : `git push --follow-tags`
4. GitHub fabrique les fichiers Mac et Windows dans un **brouillon** de version.
5. Relis le brouillon sur GitHub, puis publie-le. C'est seulement là que les apps installées voient la mise à jour.

## La clé des mises à jour

Chaque mise à jour est signée. La clé privée et son mot de passe sont dans les secrets GitHub `TAURI_SIGNING_PRIVATE_KEY` et `TAURI_SIGNING_PRIVATE_KEY_PASSWORD`, jamais dans le dépôt.

**Garde une copie des deux ailleurs, par exemple dans un gestionnaire de mots de passe.** Si la clé est perdue, les apps déjà installées ne pourront plus se mettre à jour.
