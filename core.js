// Registre des jeux et calculs communs (sans DOM). Le contrat d'un plugin est décrit dans README.md.
const GAMES = {};
const registerGame = game => { GAMES[game.id] = game; };

const totalsOf = (players, rounds) => players.map((_, i) => rounds.reduce((sum, r) => sum + r[i], 0));

// Points comptés de chaque manche : les points saisis, après les règles du jeu (pénalités…).
const scoredRounds = (game, match) => match.rounds.map((r, i) => game.scoreRound?.(r, match.closers?.[i] ?? null) ?? r);

// Feuille de score : une case par catégorie et par joueur, ligne par ligne. Donne les points par catégorie.
const sheetOf = (categories, values, n) => Object.fromEntries(categories.map((c, i) =>
  [c.id, values.slice(i * n, i * n + n).map(v => (c.score ? c.score(v ?? 0) : v ?? 0))]));
const sheetTotals = (sheet, n) => totalsOf(Array(n).fill(), Object.values(sheet));

// Classement avec ex æquo : 1, 1, 3… À total égal, le plus grand `tie` passe devant.
const rankingOf = (totals, lowestWins, tie = []) => {
  const beats = (a, b) => (totals[a] === totals[b] ? tie[a] > tie[b] : lowestWins ? totals[a] < totals[b] : totals[a] > totals[b]);
  return totals
    .map((total, player) => ({ player, total, rank: 1 + totals.filter((_, other) => beats(other, player)).length }))
    .sort((a, b) => a.rank - b.rank);
};
