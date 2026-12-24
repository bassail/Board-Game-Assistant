{
const KEY = 'scores-jeux';
const $ = s => document.querySelector(s);
const app = $('#app');
const esc = s => String(s).replace(/[&<>"']/g, c => `&#${c.charCodeAt(0)};`);

// ---------- État : tout est enregistré à chaque action, y compris l'écran affiché et la saisie en cours ----------
let saveFailed = false;
const load = () => {
  let raw = null;
  try {
    raw = localStorage.getItem(KEY);
    const s = JSON.parse(raw);
    if (Array.isArray(s?.games)) return s;
  } catch {}
  // Données illisibles : on les met de côté au lieu de les écraser.
  if (raw) try { localStorage.setItem(KEY + '-illisible', raw); } catch {}
  return { view: 'home', current: null, setup: null, games: [] };
};
const save = () => {
  try { localStorage.setItem(KEY, JSON.stringify(state)); saveFailed = false; }
  catch { saveFailed = true; }
};
let state = load();
let error = '';

const match = () => state.games.find(g => g.id === state.current && GAMES[g.gameId]);
const entryOf = m => m.edit ?? m.draft;
const newEntry = (round, values, closer = null) => ({ round, values, closer, sel: 0, undo: [], fresh: true, neg: false });
const categoriesOf = m => GAMES[m.gameId].categories?.(m.options ?? []);
const summary = m => {
  const game = GAMES[m.gameId], categories = categoriesOf(m);
  if (categories) {
    const sheet = sheetOf(categories, m.rounds[0] ?? [], m.players.length);
    const totals = sheetTotals(sheet, m.players.length);
    return { game, categories, sheet, totals, ranking: rankingOf(totals, game.lowestWins, sheet[game.tieBreak]), over: Boolean(m.win || m.rounds.length) };
  }
  const rounds = scoredRounds(game, m);
  const totals = totalsOf(m.players, rounds);
  return { game, rounds, totals, ranking: rankingOf(totals, game.lowestWins), over: m.rounds.length > 0 && game.isOver(totals) };
};
const listNames = names => new Intl.ListFormat('fr').format(names);
const winners = (m, ranking) => m.win ? m.players[m.win.player] : listNames(ranking.filter(r => r.rank === 1).map(r => m.players[r.player]));

// ---------- Écrans ----------
const header = (title, back, icon = '') => `<header>
  ${back ? `<button class="back" data-act="${back}" aria-label="Retour"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M15 4 7 12l8 8" fill="none" stroke="currentColor" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"/></svg></button>` : ''}
  <h1 tabindex="-1">${title}</h1>${icon}</header>
  ${saveFailed ? '<p class="error" role="alert">Sauvegarde impossible dans ce navigateur : la partie sera perdue si vous quittez la page.</p>' : ''}`;
// Champ de plugin donné tel quel, ou calculé d'après les extensions choisies.
const listOf = (field, options = []) => (typeof field === 'function' ? field(options) : field ?? []);
const rulesList = (game, options) => `<details><summary>Règles du score</summary><ul>${listOf(game.rules, options).map(r => `<li>${esc(r)}</li>`).join('')}</ul></details>`;
const optionNames = (game, options = []) => (game.options ?? []).filter(o => options.includes(o.id)).map(o => o.label);
const rankingList = (m, ranking, top) => `<ol class="ranking">${ranking.map(r => `<li class="${m.rounds.length && r.rank === 1 ? 'first' : ''}">
        <i>${m.rounds.length ? r.rank : ''}</i><b>${esc(m.players[r.player])}</b><strong>${r.total}</strong>
        <div class="bar"><div style="width:${Math.max(0, r.total) / top * 100}%"></div></div></li>`).join('')}</ol>`;
const winnerLine = (m, game, ranking) => {
  const first = ranking.filter(r => r.rank === 1);
  const how = m.win ? `gagne par ${game.instantWins(m.options).find(w => w.id === m.win.type).label.toLowerCase()}`
    : `${first.length > 1 ? 'gagnent' : 'gagne'} avec ${ranking[0].total} ${game.unit}${first.length === 1 && ranking[1].total === ranking[0].total ? ', au départage' : ''}`;
  return `<p class="winner"><b>${esc(winners(m, ranking))}</b> ${esc(how)}</p>`;
};
const replayButton = '<button class="main" data-act="replay">Rejouer avec les mêmes joueurs</button>';
const errorLine = () => (error ? `<p class="error" role="alert">${esc(error)}</p>` : '');

const views = {
  home() {
    const saved = state.games.filter(m => GAMES[m.gameId]).sort((a, b) => b.id - a.id);
    return `${header('Scores de jeux')}<main>
      <h2>Nouvelle partie</h2>
      <div class="games">${Object.values(GAMES).map(g => `<button class="game" style="background:${g.color}" data-act="setup" data-arg="${g.id}">
        ${g.icon}<b>${esc(g.name)}</b><span>${g.minPlayers < g.maxPlayers ? `${g.minPlayers} à ` : ''}${g.maxPlayers} joueurs</span></button>`).join('')}</div>
      <h2>Mes parties</h2>
      ${saved.length ? `<ul class="matches">${saved.map(m => {
        const { game, ranking, over } = summary(m);
        const status = over ? `Gagné par ${winners(m, ranking)}` : m.rounds.length ? `En cours, ${m.rounds.length} manche${m.rounds.length > 1 ? 's' : ''}` : game.categories ? 'En cours' : 'En cours, pas encore de manche';
        return `<li><button data-act="open" data-arg="${m.id}"><b>${esc(listNames(m.players))}</b>
          <span>${esc([game.name, ...optionNames(game, m.options)].join(' + '))}, ${new Date(m.id).toLocaleDateString('fr', { day: 'numeric', month: 'long' })}</span><span class="${over ? '' : 'live'}">${esc(status)}</span></button>
          <button class="del" data-act="deleteMatch" data-arg="${m.id}" aria-label="Supprimer la partie de ${esc(listNames(m.players))}">×</button></li>`;
      }).join('')}</ul>` : '<p>Vos parties apparaîtront ici. Elles sont enregistrées sur cet appareil.</p>'}
    </main>`;
  },

  setup() {
    const { gameId, names, input, options = [] } = state.setup;
    const game = GAMES[gameId];
    const known = [...new Set([...state.games].reverse().flatMap(m => m.players))].filter(n => !names.includes(n)).slice(0, 12);
    const full = names.length >= game.maxPlayers;
    return `${header(esc(game.name), 'home', game.icon)}<main>
      <h2>Qui joue ?</h2>
      ${full ? `<p>La table est complète : ${game.maxPlayers} joueurs maximum.</p>` : `<form id="add"><input id="name" value="${esc(input)}" maxlength="20" placeholder="Nom du joueur" aria-label="Nom du joueur" autocomplete="off" autocapitalize="words" enterkeyhint="done"><button class="main">Ajouter</button></form>`}
      ${errorLine()}
      ${known.length && !full ? `<p>Joueurs déjà venus</p><div class="chips">${known.map(n => `<button class="soft" data-act="addKnown" data-arg="${esc(n)}">+ ${esc(n)}</button>`).join('')}</div>` : ''}
      <ol class="players">${names.map((n, i) => `<li><b>${esc(n)}</b><button class="del" data-act="removePlayer" data-arg="${i}" aria-label="Retirer ${esc(n)}">×</button></li>`).join('')}</ol>
      ${game.options ? `<h2 id="ext">Extensions et variantes</h2><div class="chips" role="group" aria-labelledby="ext">
        <button class="soft" data-act="option" data-arg="" aria-pressed="${!options.length}">Aucune</button>
        ${game.options.map(o => `<button class="soft" data-act="option" data-arg="${o.id}" aria-pressed="${options.includes(o.id)}">${esc(o.label)}</button>`).join('')}</div>` : ''}
      ${rulesList(game, options)}
    </main><footer><button class="main" data-act="start">Commencer${names.length ? ` à ${names.length}` : ''}</button></footer>`;
  },

  match() {
    const m = match();
    if (categoriesOf(m)) return views.sheet(m);
    const { game, rounds, totals, ranking, over } = summary(m);
    const top = Math.max(game.target ?? 1, ...totals);
    const names = optionNames(game, m.options);
    return `${header(esc(game.name), 'home', game.icon)}<main>
      ${over ? winnerLine(m, game, ranking) : ''}
      ${names.length ? `<p>Avec ${esc(listNames(names))}.</p>` : ''}
      ${rankingList(m, ranking, top)}
      <p>${esc(game.end)}</p>
      ${m.rounds.length ? `<h2>Manches</h2><p>Touchez un numéro pour corriger la manche.</p>
      <div class="scroll"><table><thead><tr><th class="name">Joueur</th>${m.rounds.map((_, i) => `<th><button class="soft" data-act="editRound" data-arg="${i}" aria-label="Corriger la manche ${i + 1}">${i + 1}</button></th>`).join('')}</tr></thead>
      <tbody>${m.players.map((p, i) => `<tr><th class="name">${esc(p)}</th>${rounds.map(r => `<td>${r[i]}</td>`).join('')}</tr>`).join('')}</tbody></table></div>` : ''}
    </main><footer>${over
      ? replayButton
      : `<button class="main" data-act="enterRound">${m.draft ? 'Reprendre' : 'Noter'} la manche ${m.rounds.length + 1}</button>`}</footer>`;
  },

  // Jeu à catégories : une seule feuille de score, ou une victoire immédiate.
  sheet(m) {
    const { game, categories, sheet, totals, ranking, over } = summary(m);
    const names = optionNames(game, m.options);
    return `${header(esc(game.name), 'home', game.icon)}<main>
      ${over ? winnerLine(m, game, ranking) : `<h2>${m.players.map(esc).join(' contre ')}</h2>`}
      ${game.options ? `<p>${names.length ? `Avec ${esc(listNames(names))}.` : 'Sans extension.'}</p>` : ''}
      ${m.win ? '<button class="soft" data-act="cancelWin">Annuler cette victoire</button>'
        : over ? `${rankingList(m, ranking, Math.max(1, ...totals))}<h2>Détail</h2>
          <div class="scroll"><table class="detail"><thead><tr><th></th>${m.players.map(p => `<th>${esc(p)}</th>`).join('')}</tr></thead>
          <tbody>${categories.map(c => `<tr><th><i style="background:${c.color}"></i>${esc(c.label)}</th>${sheet[c.id].map(v => `<td>${v}</td>`).join('')}</tr>`).join('')}</tbody></table></div>
          <p><button class="soft" data-act="editRound" data-arg="0">Corriger le décompte</button></p>`
        : game.instantWins ? `<h2>Victoire immédiate</h2><p>Touchez le nom du vainqueur.</p>${game.instantWins(m.options ?? []).map(w => `<div class="win" role="group" aria-label="${esc(w.label)}"><span>${esc(w.label)}</span>
          ${m.players.map((p, i) => `<button class="soft" data-act="win" data-arg="${w.id}:${i}">${esc(p)}</button>`).join('')}</div>`).join('')}` : ''}
      <p>${esc(game.end)}</p>
      ${rulesList(game, m.options ?? [])}
    </main><footer>${over ? replayButton : `<button class="main" data-act="enterRound">${m.draft ? 'Reprendre le décompte' : 'Compter les points'}</button>`}</footer>`;
  },

  entry() {
    const m = match(), e = entryOf(m), game = GAMES[m.gameId];
    const categories = categoriesOf(m), n = m.players.length;
    const category = categories?.[Math.floor(e.sel / n)];
    const sheet = categories && sheetOf(categories, e.values, n);
    const quickAdd = listOf(game.quickAdd, m.options);
    const done = e.values.every(v => v !== null);
    const closer = e.closer ?? null;
    const scored = done && game.scoreRound ? game.scoreRound(e.values, closer) : e.values;
    const shownValue = i => (i === e.sel && e.neg ? '-' : '') + (e.values[i] ?? (i === e.sel && e.neg ? '' : '–')) + (scored[i] !== e.values[i] ? `<small> → ${scored[i]}</small>` : '');
    const key = (label, act, arg, attrs = '') => `<button data-act="${act}" data-arg="${arg}" ${attrs}>${label}</button>`;
    return `<div class="entry">${header(categories ? 'Décompte' : `Manche ${e.round + 1}`, 'closeEntry', m.edit && !categories ? '<button class="soft" data-act="deleteRound">Supprimer</button>' : '')}
      <main>${categories ? `<div class="sheet" style="grid-template-columns:minmax(0,1fr) repeat(${n},minmax(64px,92px))">
        <b></b>${sheetTotals(sheet, n).map((t, i) => `<b><span>${esc(m.players[i])}</span><strong>${t}</strong></b>`).join('')}
        ${categories.map((c, row) => `<span><i style="background:${c.color}"></i>${esc(c.label)}</span>${m.players.map((p, i) => {
          const at = row * n + i, v = e.values[at];
          return `<button data-act="select" data-arg="${at}" aria-pressed="${at === e.sel}" aria-label="${esc(`${c.label}, ${p} : ${v ?? 'vide'}`)}"><strong>${v ?? '–'}${c.score && v !== null ? `<small> → ${sheet[c.id][i]}</small>` : ''}</strong></button>`;
        }).join('')}`).join('')}</div>${rulesList(game, m.options ?? [])}` : `${errorLine()}<div class="tiles">${m.players.map((p, i) => `<button data-act="select" data-arg="${i}" aria-pressed="${i === e.sel}"><span>${i === closer ? '<svg viewBox="0 0 24 24" role="img" aria-label="A fini la manche"><path d="M5 22V3h14l-4 5 4 5H7v9z" fill="currentColor"/></svg>' : ''}${esc(p)}</span><strong>${shownValue(i)}</strong></button>`).join('')}</div>`}</main>
      <div class="pad">
        ${category ? errorLine() || `<p class="hint"><b>${esc(m.players[e.sel % n])}</b> ${esc(category.hint)}</p>` : ''}
        ${quickAdd.length ? `<div class="quick">${quickAdd.map(q => key(`<b>${q.points > 0 ? '+' : '−'}${Math.abs(q.points)}</b><span>${esc(q.hint)}</span>`, 'add', q.points, `style="background:${q.color};color:${q.ink}"`)).join('')}</div>` : ''}
        ${game.negative || game.closer ? `<div class="extra">${game.negative ? key('+/−', 'sign', '', 'aria-label="Changer le signe"') : ''}${game.closer ? key(esc(game.closer), 'closer', '', `aria-pressed="${closer === e.sel}"`) : ''}</div>` : ''}
        <div class="keys">${category?.choices ? `<div class="choices">${category.choices.map(c => key(c, 'choose', c, `aria-pressed="${e.values[e.sel] === c}"`)).join('')}</div>` : [1, 2, 3, 4, 5, 6, 7, 8, 9].map(d => key(d, 'digit', d)).join('')}
          ${key('<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M9 6 4 11l5 5M4 11h10a5 5 0 0 1 0 10h-3" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round"/></svg>', 'undo', '', 'aria-label="Annuler la dernière touche"')}
          ${category?.choices ? '<span></span>' : key(0, 'digit', 0)}
          ${done ? key('Valider', 'validate', '', 'class="main"') : key('Suivant', 'next', '', `class="main" ${e.values[e.sel] === null ? 'disabled' : ''}`)}</div>
      </div></div>`;
  },
};

// ---------- Actions ----------
const addName = raw => {
  const s = state.setup, name = raw.trim().replace(/\s+/g, ' ');
  if (!name) return true;
  if (s.names.some(n => n.toLowerCase() === name.toLowerCase())) { error = `${name} est déjà dans la partie.`; return false; }
  if (s.names.length >= GAMES[s.gameId].maxPlayers) return false;
  s.names.push(name);
  s.input = '';
  return true;
};
const createMatch = (gameId, players, options = []) => {
  const m = { id: Date.now(), gameId, players, options, rounds: [], draft: null, edit: null };
  state.games.push(m);
  state.current = m.id;
  state.view = 'match';
};
const setValue = compute => {
  const e = entryOf(match()), before = e.values[e.sel];
  const v = compute(before, e.fresh);
  if (Math.abs(v) > 999) return;
  e.undo.push(before);
  e.values[e.sel] = v;
  e.fresh = false;
};
const select = (e, i) => { e.sel = i; e.undo = []; e.fresh = true; e.neg = false; };
const ask = (text, label, yes) => {
  $('#ask-text').textContent = text;
  $('#ask-yes').textContent = label;
  $('#ask-yes').onclick = () => { $('#ask').close(); yes(); update(); };
  $('#ask').showModal();
};
$('#ask-no').onclick = () => $('#ask').close();

const actions = {
  home() { state.view = 'home'; },
  setup(gameId) { state.setup = { gameId, names: [], input: '', options: [] }; state.view = 'setup'; },
  open(id) { state.current = +id; state.view = entryOf(match()) ? 'entry' : 'match'; },
  deleteMatch(id) {
    const m = state.games.find(g => g.id === +id);
    ask(`Supprimer la partie de ${listNames(m.players)} ?`, 'Supprimer', () => { state.games = state.games.filter(g => g !== m); });
  },
  addKnown(name) { addName(name); },
  removePlayer(i) { state.setup.names.splice(+i, 1); },
  option(id) {
    const s = state.setup, on = s.options ?? [];
    s.options = !id ? [] : on.includes(id) ? on.filter(o => o !== id) : [...on, id];
  },
  win(arg) { const [type, player] = arg.split(':'); match().win = { type, player: +player }; },
  cancelWin() { delete match().win; },
  start() {
    const { gameId, names, input, options } = state.setup, { minPlayers } = GAMES[gameId];
    if (!addName(input)) return;
    if (names.length < minPlayers) { error = `Il faut au moins ${minPlayers} joueurs.`; return; }
    createMatch(gameId, names, options);
    state.setup = null;
  },
  replay() { const m = match(); createMatch(m.gameId, [...m.players], m.options); },
  enterRound() {
    const m = match();
    m.draft ??= newEntry(m.rounds.length, Array(m.players.length * (categoriesOf(m)?.length ?? 1)).fill(null));
    state.view = 'entry';
  },
  editRound(i) { const m = match(); m.edit = newEntry(+i, [...m.rounds[i]], m.closers?.[i]); state.view = 'entry'; },
  closeEntry() {
    const m = match();
    if (m.edit) m.edit = null;
    else if (m.draft.values.every(v => v === null) && (m.draft.closer ?? null) === null) m.draft = null;
    state.view = 'match';
  },
  deleteRound() {
    const m = match();
    ask(`Supprimer la manche ${m.edit.round + 1} ?`, 'Supprimer', () => {
      m.rounds.splice(m.edit.round, 1);
      m.closers?.splice(m.edit.round, 1);
      m.edit = null;
      if (m.draft) m.draft.round = m.rounds.length;
      state.view = 'match';
    });
  },
  select(i) { select(entryOf(match()), +i); },
  // Après sélection d'un joueur déjà noté, un chiffre remplace le score ; une touche « + » s'y ajoute.
  digit(d) {
    const e = entryOf(match());
    setValue((v, fresh) => {
      const base = fresh ? 0 : v ?? 0, size = Math.abs(base) * 10 + +d;
      return size && (base < 0 || e.neg) ? -size : size;
    });
    if (e.values[e.sel]) e.neg = false;
  },
  // Le signe se tape avant ou après le nombre.
  sign() {
    const e = entryOf(match());
    if (e.values[e.sel]) setValue(v => -v); else e.neg = !e.neg;
  },
  closer() { const e = entryOf(match()); e.closer = e.closer === e.sel ? null : e.sel; },
  choose(n) { setValue(() => +n); },
  add(n) { setValue(v => (v ?? 0) + +n); entryOf(match()).neg = false; },
  undo() {
    const e = entryOf(match());
    if (e.neg) { e.neg = false; return; }
    e.values[e.sel] = e.undo.length ? e.undo.pop() : null;
  },
  next() {
    const e = entryOf(match()), n = e.values.length;
    for (let k = 1; k < n; k++) if (e.values[(e.sel + k) % n] === null) return select(e, (e.sel + k) % n);
  },
  validate() {
    const m = match(), e = entryOf(m);
    const game = GAMES[m.gameId], categories = categoriesOf(m);
    error = (categories ? game.checkSheet?.(sheetOf(categories, e.values, m.players.length)) : game.checkRound?.(e.values, e.closer ?? null, m.options ?? [])) ?? '';
    if (error) return;
    m.rounds[e.round] = e.values;
    if (game.closer) (m.closers ??= [])[e.round] = e.closer;
    if (m.edit) m.edit = null; else m.draft = null;
    state.view = 'match';
  },
};

// ---------- Bouton retour de l'appareil ou du navigateur ----------
// L'historique du navigateur a autant d'étapes que l'écran a de niveaux sous l'accueil.
const DEPTH = { home: 0, setup: 1, match: 1, entry: 2 };
const BACK = { setup: 'home', match: 'home', entry: 'closeEntry' };
const historyDepth = () => history.state?.depth ?? 0;
let rewinding = false; // history.go() est asynchrone : son popstate n'est pas un appui sur Retour
const syncHistory = () => {
  if (rewinding) return;
  const want = DEPTH[state.view], at = historyDepth();
  for (let depth = at + 1; depth <= want; depth++) history.pushState({ depth }, '');
  if (at > want) { rewinding = true; history.go(want - at); }
};
addEventListener('popstate', () => {
  if (rewinding) { rewinding = false; syncHistory(); return; }
  if ($('#ask').open) { $('#ask').close(); syncHistory(); return; }
  error = '';
  while (DEPTH[state.view] > historyDepth()) actions[BACK[state.view]]();
  update();
});

// ---------- Rendu ----------
let shown = null;
const render = () => {
  // Écran impossible à restaurer (jeu retiré, données partielles) : retour à l'accueil.
  const ok = { home: true, setup: state.setup && GAMES[state.setup.gameId], match: match(), entry: match() && entryOf(match()) };
  if (!ok[state.view]) state.view = 'home';
  const f = document.activeElement?.dataset ?? {};
  app.innerHTML = views[state.view]();
  if (shown !== null && shown !== state.view) { scrollTo(0, 0); $('h1').focus(); }
  else if (f.act) [...document.querySelectorAll(`[data-act="${f.act}"]`)].find(b => b.dataset.arg === f.arg)?.focus({ preventScroll: true });
  shown = state.view;
  $('.tiles [aria-pressed=true], .sheet [aria-pressed=true]')?.scrollIntoView({ block: 'nearest' });
  const table = $('.scroll');
  if (table) table.scrollLeft = table.scrollWidth;
  syncHistory();
};
const update = () => { save(); render(); };

app.addEventListener('click', ev => {
  const b = ev.target.closest('[data-act]');
  if (!b) return;
  error = '';
  actions[b.dataset.act](b.dataset.arg);
  update();
});
app.addEventListener('submit', ev => {
  ev.preventDefault();
  error = '';
  addName($('#name').value);
  update();
  $('#name')?.focus();
});
app.addEventListener('input', ev => { if (ev.target.id === 'name') { state.setup.input = ev.target.value; save(); } });
// Même application ouverte dans un autre onglet : on suit ses modifications au lieu de les écraser.
addEventListener('storage', ev => { if (ev.key === KEY) { state = load(); render(); } });

render();
}
