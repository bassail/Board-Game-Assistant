// 6 qui prend ! — 104 cartes, 171 têtes de bœuf en tout.
registerGame({
  id: '6-qui-prend',
  name: '6 qui prend !',
  color: '#5b2aa8',
  icon: `<svg viewBox="0 0 120 100" aria-hidden="true">
    <path fill="#fff" d="M38 34C20 36 6 26 5 5c9 12 20 15 37 14h36c17 1 28-2 37-14-1 21-15 31-33 29z"/>
    <path fill="#f2b8a8" d="M36 38 12 42c2 10 12 14 24 10zM84 38l24 4c-2 10-12 14-24 10z"/>
    <path fill="#e2382f" d="M36 26c14-9 34-9 48 0 4 15 1 28-6 40l-4 20c-6 10-22 10-28 0l-4-20c-7-12-10-25-6-40z"/>
    <path fill="#b3221f" d="M60 19c9 0 17 2 24 7 4 15 1 28-6 40l-4 20c-3 5-8 8-14 8z"/>
    <path fill="#f7cdbf" d="M43 72c10-7 24-7 34 0l-3 14c-6 10-22 10-28 0z"/>
    <circle cx="48" cy="45" r="5" fill="#fff"/><circle cx="72" cy="45" r="5" fill="#fff"/>
    <circle cx="49" cy="46" r="2.5" fill="#1d1233"/><circle cx="71" cy="46" r="2.5" fill="#1d1233"/>
    <circle cx="53" cy="80" r="3" fill="#1d1233"/><circle cx="67" cy="80" r="3" fill="#1d1233"/>
  </svg>`,
  minPlayers: 2,
  maxPlayers: 10,
  unit: 'têtes de bœuf',
  lowestWins: true,
  target: 66,
  end: 'Fin de partie au-delà de 66 têtes de bœuf.',
  rules: [
    'À la fin de chaque manche, chacun compte les têtes de bœuf des cartes ramassées.',
    'Une carte vaut 1 tête ; en 5, elle en vaut 2 ; en 0, elle en vaut 3 ; un doublet (11, 22…) en vaut 5 ; le 55 en vaut 7.',
    'La partie s’arrête à la fin de la manche où un joueur dépasse 66 têtes.',
    'Le joueur qui a le moins de têtes de bœuf gagne.',
  ],
  // Une touche par type de carte : on compte sa pile sans calcul mental.
  quickAdd: [
    { points: 1, hint: 'autres', color: '#fff', ink: '#1d1233' },
    { points: 2, hint: 'en 5', color: '#1f66b8', ink: '#fff' },
    { points: 3, hint: 'en 0', color: '#f7bd1b', ink: '#1d1233' },
    { points: 5, hint: 'doublets', color: '#cc2a25', ink: '#fff' },
    { points: 7, hint: 'le 55', color: '#5b2aa8', ink: '#fff' },
  ],
  isOver: totals => totals.some(t => t > 66),
  checkRound: points => {
    const sum = points.reduce((a, b) => a + b, 0);
    return sum > 171 ? `Total de la manche : ${sum} têtes, alors que le jeu n’en contient que 171.` : null;
  },
});
