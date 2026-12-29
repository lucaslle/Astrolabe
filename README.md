# Astrolabe

App de bureau pour étudiant, sur Mac et Windows : cours, révisions, tâches, habitudes, budget, notes, santé et objectifs. Tout reste sur l'ordinateur.

## Installer

Télécharge le fichier pour ton ordinateur sur la [page de la dernière version](https://github.com/lucaslle/Astrolabe/releases/latest). Au premier lancement, un avertissement s'affiche, car l'app n'a pas de certificat payant.

**Mac** (puce Apple, macOS 13.3 ou plus récent)

1. Ouvre le fichier `.dmg` et glisse **Astrolabe** dans **Applications**.
2. Ouvre l'app. Le Mac refuse : ferme le message.
3. Va dans **Réglages Système**, **Confidentialité et sécurité**, puis clique sur **Ouvrir quand même**.

**Windows**

1. Ouvre le fichier `-setup.exe`.
2. Si Windows affiche un avertissement, clique sur **Informations complémentaires**, puis sur **Exécuter quand même**.

Un souci ? [Le guide détaillé](INSTALLER.md) explique chaque étape.

## Utiliser

À la première ouverture, donne ton prénom, choisis un thème, puis pars de zéro ou regarde l'app avec des exemples. Un bandeau permet de les effacer d'un clic.

| Écran | Ce que tu y fais |
|---|---|
| **Aujourd'hui** | Coche tes habitudes, tes tâches et tes révisions. Chaque étape rapproche le voilier du phare. |
| **Mémoire** | Écris des notes, relie-les entre elles, et cherche dans toute l'app. |
| **Études** | Ajoute tes matières, tes notes et tes partiels. L'app répartit les chapitres à réviser jusqu'à la veille. |
| **Calendrier** | Clique sur un jour pour voir ce qui est prévu ou ajouter un rendez-vous. |
| **Budget** | Note tes dépenses et tes entrées, et mets de l'argent de côté. L'app calcule ce qu'il te reste par jour. |
| **Santé et objectifs** | Suis ton sommeil, l'eau et le sport, et découpe tes objectifs en étapes. |
| **Mon compte** (le rond en haut à droite) | Change ton prénom, ton thème ou le mode sombre, et gère tes données. |

- **Modifier ou supprimer** : clique sur le crayon. Après une suppression, **Annuler** reste affiché en bas.
- **Décaler une révision** : clique sur **Reporter**, le chapitre passe à un autre jour.
- **Gagner des milles** : une habitude en rapporte 10, une tâche 15, un chapitre 20 et une étape d'objectif 50. Tous les 500, tu montes en grade, de Moussaillon à Amiral.
- **Enregistrer** : c'est automatique. L'app garde aussi une sauvegarde par jour, à restaurer depuis **Mon compte**.
- **Changer d'ordinateur** : **Exporter** sur l'ancien, **Importer** sur le nouveau, dans **Mon compte**. Ça marche entre Mac et Windows.
- **Mettre à jour** : l'app te prévient quand une nouvelle version sort. Rien ne s'installe sans ton accord.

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
