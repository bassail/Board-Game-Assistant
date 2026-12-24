# Scores de jeux

Application web statique, sans installation ni compilation. Ouvrir `index.html`, ou déposer le dossier sur
n'importe quel hébergement statique pour y accéder depuis un téléphone. Les parties sont gardées dans le
`localStorage` du navigateur.

Tests : `node test.mjs`

## Déploiement

Chaque push sur `main` lance les tests puis déploie sur <https://bassail.github.io/Board-Game-Assistant/>
(`.github/workflows/deploy.yml`). À faire une seule fois : dans les réglages du dépôt, Pages > Source > GitHub Actions.

## Ajouter un jeu

1. Créer `games/mon-jeu.js` (prendre `games/6-qui-prend.js` pour modèle).
2. Ajouter `<script src="games/mon-jeu.js"></script>` dans `index.html`, avant `app.js`.

| Champ de `registerGame({...})` | Rôle |
|---|---|
| `id` | Identifiant enregistré avec les parties : ne plus le changer ensuite |
| `name`, `color`, `icon` | Nom, couleur de fond de la tuile, SVG |
| `minPlayers`, `maxPlayers` | Nombre de joueurs |
| `unit` | Ce que l'on compte, au pluriel |
| `lowestWins` | `true` si le plus petit total gagne |
| `rules` | Phrases affichées dans « Règles du score » (liste, ou fonction des extensions choisies) |
| `options` (facultatif) | Extensions et variantes proposées en début de partie : `{ id, label }` |
| `isOver(totals)` | Fin de partie, évaluée après chaque manche |
| `end` | Phrase affichée sous le classement : quand la partie s'arrête |
| `target` (facultatif) | Total de fin de partie, pour la longueur des barres |
| `quickAdd` (facultatif) | Touches « + » ou « − » : `{ points, hint, color, ink }` (liste, ou fonction des extensions choisies) |
| `negative` (facultatif) | `true` pour autoriser les scores négatifs (touche +/−) |
| `closer` (facultatif) | Texte de la touche qui désigne le joueur ayant fini la manche |
| `checkRound(points, closer, options)` (facultatif) | Message d'erreur si la manche est impossible, sinon `null` |
| `scoreRound(points, closer)` (facultatif) | Points comptés à partir des points saisis (pénalités…) |

`closer` est la position du joueur dans la liste, ou `null` s'il n'est pas désigné.

Un jeu se note soit par manches, avec un nombre entier par joueur (6 qui prend, Skyjo), soit en une seule
feuille de score par catégories (7 Wonders Duel).

### Jeu à feuille de score

`categories` remplace `isOver`, `target`, `quickAdd`, `negative`, `closer`, `checkRound` et `scoreRound`.
`options` est la liste des `id` d'extensions choisies.

| Champ | Rôle |
|---|---|
| `categories(options)` | Lignes de la feuille : `{ id, label, color, hint }`, plus `choices` (seules valeurs possibles) ou `score(valeur)` (conversion en points) |
| `tieBreak` (facultatif) | `id` de la catégorie qui départage les égalités |
| `instantWins(options)` (facultatif) | Victoires sans décompte : `{ id, label }` |
| `checkSheet(points)` (facultatif) | Message d'erreur ou `null` ; `points` donne les points des joueurs par `id` de catégorie |

Pour des extensions données, ne plus changer l'ordre des catégories : les parties enregistrées en dépendent.
