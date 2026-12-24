// Skyjo — 150 cartes : cinq -2, dix -1, quinze 0, puis dix de chaque de 1 à 12.
// Option Skyjo Action : cartes Action non jouées et séries d'étoiles changent le score de la manche.
registerGame({
  id: 'skyjo',
  name: 'Skyjo',
  color: '#0b6b78',
  icon: `<svg viewBox="0 0 120 100" aria-hidden="true" font-family="Lilita,system-ui,sans-serif" font-size="26" text-anchor="middle">
    <g transform="rotate(-16 60 120)"><rect x="17" y="18" width="42" height="62" rx="7" fill="#fff"/><rect x="21" y="22" width="34" height="54" rx="4" fill="#33409e"/><text x="38" y="58" fill="#fff">-2</text></g>
    <g transform="rotate(16 60 120)"><rect x="61" y="18" width="42" height="62" rx="7" fill="#fff"/><rect x="65" y="22" width="34" height="54" rx="4" fill="#cc2a25"/><text x="82" y="58" fill="#fff">12</text></g>
    <rect x="37" y="10" width="46" height="68" rx="7" fill="#0b6b78"/><rect x="39" y="12" width="42" height="64" rx="7" fill="#fff"/><rect x="43" y="16" width="34" height="56" rx="4" fill="#8fd6f2"/><text x="60" y="53" fill="#1d1233">0</text>
  </svg>`,
  minPlayers: 2,
  maxPlayers: 8,
  unit: 'points',
  lowestWins: true,
  target: 100,
  end: 'Fin de partie dès qu’un joueur atteint 100 points.',
  options: [{ id: 'action', label: 'Action' }],
  rules: options => [
    'À la fin de chaque manche, chacun additionne ses cartes restantes, de -2 à 12.',
    ...(options.includes('action') ? [
      'Skyjo Action : +10 par carte Action encore devant soi, -10 par série de 3 étoiles et -15 par série de 4. Une étoile seule vaut 0 et ne compte que dans une série.',
      'Pour la saisie, tapez d’abord le total des cartes, puis les touches +10, −10 ou −15.',
    ] : []),
    'Celui qui a fini la manche voit ses points doublés s’il n’a pas, seul, le plus petit score. Un score négatif ou nul n’est jamais doublé.',
    'La partie s’arrête à la fin de la manche où un joueur atteint 100 points.',
    'Le joueur qui a le moins de points gagne.',
  ],
  negative: true,
  quickAdd: options => options.includes('action') ? [
    { points: 10, hint: 'carte Action', color: '#cc2a25', ink: '#fff' },
    { points: -10, hint: '3 étoiles', color: '#f7bd1b', ink: '#1d1233' },
    { points: -15, hint: '4 étoiles', color: '#f7bd1b', ink: '#1d1233' },
  ] : [],
  closer: 'A fini la manche',
  isOver: totals => totals.some(t => t >= 100),
  checkRound: (points, closer, options) => {
    if (closer === null) return 'Qui a fini la manche ? Choisissez ce joueur, puis touchez « A fini la manche ».';
    // 12 cartes au plus : de 5 × -2 + 7 × -1 à 10 × 12 + 2 × 11.
    // Action : au mieux 3 séries de 4 étoiles ; au pire 30 cartes Action en plus.
    const [min, max] = options.includes('action') ? [-45, 442] : [-17, 142];
    const bad = points.find(p => p < min || p > max);
    return bad === undefined ? null : `${bad} points : score impossible (de ${min} à ${max}).`;
  },
  scoreRound: (points, closer) => points.map((p, i) =>
    i === closer && p > 0 && points.some((other, j) => j !== i && other <= p) ? p * 2 : p),
});
