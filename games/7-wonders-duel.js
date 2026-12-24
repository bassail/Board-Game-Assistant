// 7 Wonders Duel — décompte par catégories. Leaders : extension fan de Michael Gallo, règles françaises v1.1.1.
registerGame({
  id: '7-wonders-duel',
  name: '7 Wonders Duel',
  color: '#80500f',
  icon: `<svg viewBox="0 0 120 100" aria-hidden="true">
    <circle cx="84" cy="28" r="17" fill="#f7bd1b"/>
    <path fill="#d9973a" d="M78 38 116 88H52z"/><path fill="#b06f1f" d="M78 38 116 88H86z"/>
    <path fill="#f6d28b" d="M44 14 92 88H4z"/><path fill="#d9a04a" d="M44 14 92 88H54z"/>
    <path fill="#1d1233" d="M38 88V74a6 6 0 0 1 12 0v14z"/>
    <path d="M27 50h33M17 67h18M53 67h20" stroke="#80500f" stroke-width="2.5"/>
  </svg>`,
  minPlayers: 2,
  maxPlayers: 2,
  unit: 'points',
  end: 'Le plus grand total gagne. Égalité : le plus de points en bâtiments civils (bleus) l’emporte, sinon la victoire est partagée.',
  options: [
    { id: 'pantheon', label: 'Panthéon' },
    { id: 'agora', label: 'Agora' },
    { id: 'leaders', label: 'Leaders (fan)' },
  ],
  // L'ordre des lignes est celui des parties enregistrées : pour des extensions données, ne plus le changer.
  categories: options => {
    const has = id => options.includes(id);
    return [
      { id: 'civils', label: 'Bâtiments civils', color: '#1f66b8', hint: 'Points des cartes bleues.' },
      { id: 'science', label: 'Science', color: '#23803c', hint: 'Points des cartes vertes.' },
      { id: 'commerce', label: 'Commerce', color: '#f7bd1b', hint: 'Points des cartes jaunes.' },
      // Panthéon retire les Guildes, mais Ramsès (Leaders) permet d'en construire une hors structure.
      (!has('pantheon') || has('leaders')) && { id: 'guildes', label: 'Guildes', color: '#6b2bb3', hint: 'Points des cartes violettes.' },
      has('pantheon') && { id: 'temples', label: 'Grands Temples', color: '#c2569b', hint: '1, 2 ou 3 Grands Temples construits : 5, 12 ou 21 points.', choices: [0, 5, 12, 21] },
      { id: 'merveilles', label: 'Merveilles', color: '#a8702a', hint: `Points des Merveilles construites.${has('leaders') ? ' Abu Simbel : 2 × le coût du leader enterré.' : ''}` },
      { id: 'progres', label: 'Progrès', color: '#2f9c86', hint: `Points des jetons Progrès.${has('pantheon') ? ' Mysticisme : 2 par jeton Mythologie ou Offrande.' : ''}` },
      has('pantheon') && { id: 'divinites', label: 'Divinités', color: '#e08a1e', hint: 'Aphrodite : 9 points. Astarté : 1 point par pièce restée sur sa carte.' },
      has('agora') && { id: 'senat', label: 'Sénat', color: '#8b8b95', hint: 'Points (1, 2 ou 3) des Chambres que vous contrôlez.' },
      has('leaders') && { id: 'leaders', label: 'Leaders', color: '#d8d2c4', hint: 'Points des leaders recrutés et non enterrés : aide sous la feuille.' },
      { id: 'tresor', label: 'Trésor (pièces)', color: '#e3c04f', hint: 'Entrez le nombre de pièces : 1 point par lot de 3.', score: coins => Math.floor(coins / 3) },
      { id: 'militaire', label: 'Militaire', color: '#cc2a25', hint: 'Zone du pion Conflit : seul le joueur qui menace l’autre marque.', choices: [0, 2, 5, 10] },
    ].filter(Boolean);
  },
  tieBreak: 'civils',
  instantWins: options => [
    { id: 'militaire', label: 'Suprématie militaire' },
    { id: 'scientifique', label: 'Suprématie scientifique' },
    ...(options.includes('agora') ? [{ id: 'politique', label: 'Suprématie politique' }] : []),
  ],
  rules: options => [
    'Suprématie militaire : le pion Conflit atteint la capitale adverse. Suprématie scientifique : 6 symboles différents. La partie s’arrête aussitôt.',
    ...(options.includes('agora') ? ['Suprématie politique (Agora) : contrôler les 6 Chambres du Sénat.'] : []),
    'Sinon, on compte les points à la fin de l’Âge III.',
    ...(options.includes('leaders') ? [
      'Leaders à points fixes : Cléopâtre 5, Néfertiti 4, Zénobie 3, Sappho 2.',
      '1 point par carte : Hypatie (verte), Nabuchodonosor (bleue), Périclès (rouge), Phidias (marron), Varron (jaune). 2 points par carte : Praxitèle (grise), Hiram (guilde).',
      'Amytis : 2 par Merveille construite. Aristote : 3 par jeton Progrès. Midas : 1 par lot de 3 pièces. Vitruve : 2 par paire de cartes partageant un symbole de chaînage.',
      'Justinien : 3 par série bleue, rouge, verte. Platon : 7 par série des 7 couleurs.',
      'Alexandre : 2 ou 5 selon le plus fort saccage infligé (2 ou 5 pièces), sans cumul.',
    ] : []),
  ],
  checkSheet: ({ militaire, temples }) => {
    if (militaire.every(p => p > 0)) return 'Un seul joueur peut marquer des points militaires.';
    const count = temples?.reduce((sum, p) => sum + [0, 5, 12, 21].indexOf(p), 0);
    return count > 3 ? 'Il n’y a que 3 Grands Temples en jeu.' : null;
  },
});
