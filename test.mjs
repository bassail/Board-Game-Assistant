// node test.mjs
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import vm from 'node:vm';

const read = f => readFileSync(new URL(f, import.meta.url), 'utf8');
const { GAMES, totalsOf, rankingOf, scoredRounds, sheetOf, sheetTotals } = vm.runInThisContext(
  `(() => { ${read('core.js')}\n${read('games/6-qui-prend.js')}\n${read('games/skyjo.js')}\n${read('games/7-wonders-duel.js')}\nreturn { GAMES, totalsOf, rankingOf, scoredRounds, sheetOf, sheetTotals }; })()`);
const game = GAMES['6-qui-prend'];

assert.deepEqual(totalsOf(['A', 'B'], []), [0, 0]);
assert.deepEqual(totalsOf(['A', 'B'], [[3, 10], [4, 0]]), [7, 10]);
assert.deepEqual(rankingOf([20, 5, 5, 70], true).map(r => [r.player, r.rank]), [[1, 1], [2, 1], [0, 3], [3, 4]]);
assert.deepEqual(rankingOf([20, 5], false).map(r => r.player), [0, 1]);

assert.equal(game.isOver([66, 0]), false, 'à 66 pile, on continue');
assert.equal(game.isOver([67, 0]), true);
assert.equal(game.checkRound([171, 0]), null);
assert.match(game.checkRound([171, 1]), /172/);

// Le maximum de 171 découle bien de la valeur des 104 cartes.
const heads = n => (n === 55 ? 7 : n % 11 === 0 ? 5 : n % 10 === 0 ? 3 : n % 5 === 0 ? 2 : 1);
assert.equal(Array.from({ length: 104 }, (_, i) => heads(i + 1)).reduce((a, b) => a + b), 171);

const skyjo = GAMES.skyjo;
assert.deepEqual(skyjo.scoreRound([10, 20], 0), [10, 20], 'seul plus petit : pas de pénalité');
assert.deepEqual(skyjo.scoreRound([10, 5], 0), [20, 5]);
assert.deepEqual(skyjo.scoreRound([10, 10], 0), [20, 10], 'égalité : doublé');
assert.deepEqual(skyjo.scoreRound([-2, -5], 0), [-2, -5], 'négatif : jamais doublé');
assert.equal(skyjo.isOver([99, 0]), false);
assert.equal(skyjo.isOver([100, 0]), true);
assert.ok(skyjo.checkRound([1, 2], null, []));
assert.equal(skyjo.checkRound([-17, 142], 0, []), null);
assert.ok(skyjo.checkRound([-18, 0], 0, []));
assert.ok(skyjo.checkRound([143, 0], 0, []));
// Skyjo Action : trois séries de 4 étoiles d'un côté, cartes Action restantes de l'autre.
assert.equal(skyjo.checkRound([-45, 152], 0, ['action']), null);
assert.ok(skyjo.checkRound([-46, 0], 0, ['action']));
assert.deepEqual(skyjo.quickAdd([]), []);
assert.deepEqual(skyjo.quickAdd(['action']).map(q => q.points), [10, -10, -15]);
// Parties enregistrées avant l'ajout de `closers`.
assert.deepEqual(scoredRounds(game, { rounds: [[3, 4]] }), [[3, 4]]);
assert.deepEqual(scoredRounds(skyjo, { rounds: [[9, 1], [9, 1]], closers: [0, 1] }), [[18, 1], [9, 1]]);

const duel = GAMES['7-wonders-duel'];
const lines = (...options) => duel.categories(options).map(c => c.id);
const base = ['civils', 'science', 'commerce', 'guildes', 'merveilles', 'progres', 'tresor', 'militaire'];
assert.deepEqual(lines(), base);
assert.deepEqual(lines('agora').filter(c => !base.includes(c)), ['senat']);
assert.deepEqual(lines('leaders').filter(c => !base.includes(c)), ['leaders']);
assert.deepEqual(lines('pantheon').filter(c => !base.includes(c)), ['temples', 'divinites']);
assert.ok(!lines('pantheon').includes('guildes'), 'les Grands Temples remplacent les Guildes');
assert.ok(lines('pantheon', 'leaders').includes('guildes'), 'Ramsès');
assert.equal(lines('pantheon', 'agora', 'leaders').length, 12);
assert.deepEqual(duel.instantWins([]).map(w => w.id), ['militaire', 'scientifique']);
assert.ok(duel.instantWins(['agora']).some(w => w.id === 'politique'));

const sheet = sheetOf(duel.categories([]), [20, 15, 3, 0, 0, 5, 0, 0, 6, 9, 0, 0, 8, 9, 2, 0], 2);
assert.deepEqual(sheet.tresor, [2, 3], '8 pièces : 2 points ; 9 pièces : 3 points');
assert.deepEqual(sheetTotals(sheet, 2), [33, 32]);
assert.deepEqual(rankingOf([30, 30], false, [10, 12]).map(r => [r.player, r.rank]), [[1, 1], [0, 2]], 'départage aux bleues');
assert.deepEqual(rankingOf([30, 30], false, [12, 12]).map(r => r.rank), [1, 1], 'victoire partagée');
assert.ok(duel.checkSheet({ militaire: [2, 5] }));
assert.equal(duel.checkSheet({ militaire: [0, 5] }), null);
assert.ok(duel.checkSheet({ militaire: [0, 0], temples: [12, 12] }));
assert.equal(duel.checkSheet({ militaire: [0, 0], temples: [12, 5] }), null);
console.log('OK');
