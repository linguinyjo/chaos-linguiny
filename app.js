{
const G = window.GUIDE, $ = id => document.getElementById(id), page = $('page'), find = $('find'), found = $('found');
const esc = v => String(v).replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const num = n => Number(n).toLocaleString('en-GB'), span = ([a, b]) => a === b ? num(a) : a < 0 || b < 0 ? `${num(a)} to ${num(b)}` : `${num(a)}–${num(b)}`;
const cap = s => s[0].toUpperCase() + s.slice(1), low = s => s.toLowerCase();
const areaOf = Object.fromEntries(G.areas.map(a => [a.k, a])), classOf = Object.fromEntries(G.classes.map(c => [c.n, c]));
const byName = (a, b) => a.n.localeCompare(b.n), hunts = G.areas.filter(a => a.l).sort(byName);
let mark = '', upTo = '';
/* The guide speaks in circles, as the server defines them. Something that starts or ends partway through a circle names its level instead, never both. */
const STARTS = [1, 11, 41, 71, 99], circle = l => STARTS.filter(s => s <= l).length, lastOf = c => (STARTS[c] || 100) - 1;
const circles = (a, b = a) => circle(a) === circle(b) ? `Circle ${circle(a)}` : `Circles ${circle(a)}–${circle(b)}`;
const needs = (a, b) => STARTS.includes(a) && (!b || b === lastOf(circle(b))) ? circles(a, b || a) : b ? `Levels ${a}–${b}` : `Level ${a}`;
const needCell = (a, b) => `<span data-v="${a}">${needs(a, b)}</span>`;

/* Widths by heading, the same in every table, so the columns of a page line up. The column without a width takes what is left. */
const WIDE = { Name: '15%', Level: '6em', Stats: '8.6em', Mana: '5em', Lines: '4.8em', 'Required skills': '12%', 'Required items': '13%', 'Learned from': '11%', Cooldown: '6.6em',
  Type: '6.6em', 'Worn by': '6em', Needs: '7.6em', Price: '6.2em', 'Where to get it': '25%', Class: '7em', Start: '15%', Reward: '20%', Again: '8em', Place: '22%', 'Who may enter': '15%' };
/* cols: [heading, row => html, class of the cell]. The first column names the row. A column with nothing in it is left out, but Effect stays: it is the one that stretches. */
const table = (cols, rows, name = r => r.n, even = true) => {
  const body = rows.map(r => cols.map(c => c[1](r))), use = cols.map((c, i) => i).filter(i => body.some(b => b[i] !== '') || cols[i][0] === 'Effect');
  const plain = h => h.replace(/<small>.*/, '');
  return `<div class="scroll"><table class="data${even ? ' even' : ''}"><colgroup>${use.map(i => { const w = cols[i][3] || WIDE[plain(cols[i][0])]; return `<col${w && (even || !i) ? ` style="width:${w}"` : ''}>`; }).join('')}</colgroup><thead><tr>${use.map(i => `<th scope="col" class="${cols[i][2] === 'num' ? 'num' : ''}"><button type="button" data-sort>${cols[i][0]}</button></th>`).join('')}</tr></thead><tbody>${rows.map((r, k) => `<tr data-n="${esc(name(r))}"${typeof r.l === 'number' ? ` data-lv="${r.l}"` : ''}>${use.map(i => i ? `<td class="${cols[i][2] || ''}" data-l="${plain(cols[i][0])}">${body[k][i] === '' ? '<span class="dim">–</span>' : body[k][i]}</td>` : `<th scope="row">${body[k][0]}</th>`).join('')}</tr>`).join('')}</tbody></table></div>`;
};

/* ---------- which list something belongs to: Common or a class ---------- */
const STAFF = ['Priest', 'Wizard', 'Druid'];
const groupsOf = e => e.k === 'Staff' ? STAFF : [e.c || 'Common'];
const order = ['Common', ...G.classes.map(c => c.n)], gearGroups = order.filter(g => G.equipment.some(e => groupsOf(e).includes(g)));
/* the class tree beside the tables: advanced classes under their first class. Narrow screens get a drop-down list. */
const tree = (kind, list, on) => {
  const tab = (g, cls = '') => `<a class="${cls}" href="#${kind}-${low(g)}"${g === on ? ' aria-current="page"' : ''}>${g}</a>`, opt = (g, t = g) => `<option value="${kind}-${low(g)}"${g === on ? ' selected' : ''}>${t}</option>`;
  const kin = G.classes.filter(c => !c.b).map(b => [b.n, G.classes.filter(c => c.b === b.n && list.includes(c.n)).map(c => c.n)]);
  return `<nav class="tree" aria-label="Common or class">${tab('Common', 'first')}${kin.map(([b, adv]) => `${tab(b, 'first')}<div class="under">${adv.map(c => tab(c)).join('')}</div>`).join('')}</nav>
  <label class="pick"><span>Class</span><select id="pick">${opt('Common')}${kin.map(([b, adv]) => opt(b) + adv.map(c => opt(c, `\u00a0\u00a0\u00a0${c}`)).join('')).join('')}</select></label>`;
};
/* buttons that jump to a table, and the circle list */
const tools = heads => `<div class="tools"><div class="jump">${heads.length > 1 ? heads.map(h => `<button type="button" data-jump="${h}">${h}</button>`).join('') : ''}</div>
  <label class="level">Show up to <select id="level"><option value="">Any circle</option>${[1, 2, 3, 4].map(c => `<option value="${c}"${upTo === String(c) ? ' selected' : ''}>Circle ${c} (levels ${STARTS[c - 1]}–${lastOf(c)})</option>`).join('')}</select></label></div><p class="none" id="none" hidden>Nothing here at that circle yet.</p>`;
const block = (h, t) => `<div class="block" data-h="${h}"><h2 class="band">${h}</h2>${t}</div>`;
const itemLink = n => { const e = G.equipment.find(x => x.n === n); return e ? `<a href="#equipment-${low(groupsOf(e)[0])}" data-mark="${esc(n)}">${esc(n)}</a>` : esc(n); };
const areaKey = Object.fromEntries(G.areas.map(a => [a.n, a.k]));
const beastLink = (n, area) => `<a href="#area-${areaKey[area]}" data-mark="${esc(n)}">${esc(n)}</a>`;

/* ---------- tables ---------- */
const abilityTable = (rows, spells) => table([
  ['Name', a => esc(a.n)], ['Level', a => needCell(a.l), 'n'],
  ['Stats<small>Str Int Wis Con Dex</small>', a => a.r ? a.r.join(' ') : '', 'n'],
  ['Description', a => esc(a.d), 'wide'],
  ...(spells ? [['Mana', a => num(a.mp || 0), 'num'], ['Lines', a => a.cl || '0', 'num']] : []),
  ['Required skills', a => a.pr.map(esc).join(', ') || ''],
  ['Required items', a => [a.g ? `${num(a.g)} coins` : '', ...a.it.map(esc)].filter(Boolean).join(', ')],
  ['Learned from', a => a.w.map(esc).join(', ')], ['Cooldown', a => `${a.cd}s`, 'num']
], rows);
const abilities = c => ['skill', 'spell'].map(t => [t, G.abilities.filter(a => a.t === t && a.c === c)]).filter(x => x[1].length).map(([t, l]) => block(cap(t) + 's', abilityTable(l, t === 'spell'))).join('');
const where = e => {
  const by = t => e.w.filter(w => w[0] === t), out = [], shop = by('shop'), named = shop.filter(s => s[1]), d = by('drop');
  if (shop.length) out.push(named.length ? `Sold by ${named.map(s => `${esc(s[1])} in ${esc(s[2])}`).join(', ')}` : 'Sold by a teacher you have to find');
  by('quest').forEach(q => out.push(`Reward: ${esc(q[1])}`)); by('craft').forEach(q => out.push(`Made with ${esc(q[1])}`));
  const list = d.map(w => `${beastLink(w[1], w[2])} (${esc(w[2])}, ${w[3]})`).join(', ');
  if (d.length) out.push(d.length < 4 ? `Dropped by ${list}` : `<details><summary>Dropped by ${d.length} kinds of monster</summary>${list}</details>`);
  return out.map(x => `<div>${x}</div>`).join('') || ' ';   // a space keeps the cell blank instead of "None"
};
const effect = e => [...e.m.map(([k, v]) => `${v > 0 ? '+' : ''}${num(v)} ${k}`), ...(e.e ? [e.e === 'random' ? 'Random element' : `${cap(e.e)} ${e.s === 'necklace' ? 'attack' : 'defense'}`] : [])].join(', ');
const PLURAL = { weapon: 'Weapons', armor: 'Armor', shield: 'Shields', helmet: 'Helmets', necklace: 'Necklaces', earrings: 'Earrings', ring: 'Rings', gauntlet: 'Gauntlets', belt: 'Belts', greaves: 'Greaves', boots: 'Boots' };
const itemTables = g => Object.keys(PLURAL).map(s => [s, G.equipment.filter(e => e.s === s && groupsOf(e).includes(g))]).filter(x => x[1].length).map(([s, l]) => block(PLURAL[s], table([
  ['Name', e => esc(e.n)], ['Level', e => needCell(e.l), 'n'], ['Effect', effect, 'wide'], ['Type', e => e.k], ['Worn by', e => ({ M: 'Men', F: 'Women' })[e.g] || ''],
  ['Needs', e => ({ Staff: 'Staff Mastery', Bow: 'Archery', Harp: 'Instrumental' })[e.k] || (e.nm ? 'Not for monks' : '')], ['Price', e => e.p ? num(e.p) : '<span class="dim">Not sold</span>', 'num'], ['Where to get it', where, 'wide']
], l))).join('');
const fold = (l, n, what) => l.length > n ? `<details><summary>${l.length} ${what}</summary>${l.join(', ')}</details>` : l.join(', ');
const HUE = { fire: '#d2553d', water: '#4a86b8', wind: '#8fae7c', earth: '#a9793f', light: '#e0c050', darkness: '#6d5a80' };
const beastTable = rows => table([
  ['Name', m => esc(m.n)], ['Level', m => `<span data-v="${m.l[0]}">${circles(...m.l)}</span>`, 'n'], ['Maps', m => fold(m.m.map(esc), 3, 'maps')],
  ['HP', m => span(m.hp), 'num'], ['AC', m => span(m.ac), 'num'], ['Exp', m => span(m.xp), 'num'], ['Element', m => m.e === 'none' ? '' : m.e === 'random' ? 'Random' : `<span class="el" style="--e:${HUE[m.e] || 'gray'}">${cap(m.e)}</span>`], ['Attacks first', m => m.ag ? 'Yes' : 'No'],
  ['Drops', m => fold(m.dr.map(([i, c]) => `${itemLink(i)} <span class="dim">${c}</span>`), 4, 'items'), 'wide'],
  ['Spells', m => fold(m.sp.map(esc), 4, 'spells')]
], rows, r => r.n, false);
const entry = a => a.only ? `${a.only}s only` : a.gate ? (a.gate[1] ? needs(...a.gate) : `${needs(a.gate[0])} and up`) : 'Everyone';
const areaTable = rows => table([['Name', a => `<a href="#area-${a.k}">${esc(a.n)}</a>`], ['Description', a => esc(a.d), 'wide'], ['Who may enter', entry]], rows);

const questTable = (rows, cls) => table([
  ['Name', q => esc(q.n)], ['Level', q => needCell(q.l, q.h), 'n', '7.6em'],
  ['Start', q => q.w ? `${esc(q.w[0])}<br><a href="#area-${q.w[2]}">${esc(q.w[1])}</a>` : 'Someone you have to find'],
  ['What to do', q => esc(q.d), 'wide'], ...(cls ? [['Class', q => esc(q.c)]] : []), ['Reward', q => q.r.map(x => `<div>${itemLink(x)}</div>`).join('') || ' ', 'mid'],
  ['Again', q => q.again === null ? ' ' : q.again < 0 ? 'As often as you like' : q.again ? `Every ${q.again} hours` : 'Once']
], rows);
const QUESTS = [['start', 'Getting started'], ['more', 'Adventures'], ['dugon', 'The dugons of the monk'], ['path', 'Advanced paths']];

/* ---------- pages ---------- */
const V = {
  home: () => `<section class="hero"><div><h1>${esc(G.game)}</h1><p>The player's guide. Look something up, or pick a page.</p></div></section><section class="start"><div id="slot"></div>
  <nav class="doors" aria-label="Pages">${[['play', 'Play', 'Download the launcher and get started'], ['classes', 'Classes', 'Skills and spells, and who teaches them'], ['equipment', 'Equipment', 'What to wear, and where to get it'], ['areas', 'Areas', 'Monsters, drops, shops and trainers'], ['quests', 'Quests', 'Where they start, and what you get']].map(([k, n, d]) => `<a href="#${k}"><b>${n}</b>${d}</a>`).join('')}</nav></section>`,
  play: () => `<section><div class="head"><div><h1>Play</h1><p>You need a Windows 10 or 11 PC. The launcher sets up the game in its own folder and leaves your official Dark Ages as it is.</p></div></div>
  <ol class="steps"><li><h2>Install Dark Ages</h2><p>Our game needs the official Dark Ages, version 7.41. Get it from the <a href="https://www.darkages.com/download/download.html" rel="noopener">official download page</a>. If you have it already, go to step 2.</p></li>
  <li><h2>Download the launcher</h2><div id="get"><p class="dim">Looking for the download.</p></div></li>
  <li><h2>Start it</h2><p>Open ChaosLauncher.exe. Windows may say it protected your PC, because the launcher is new and not signed. Choose <b>More info</b>, then <b>Run anyway</b>.</p></li>
  <li><h2>Play</h2><p>The launcher finds Dark Ages, adds our art and lights up the Play button. If it can't find the game, choose its folder at the bottom of the window. Then create a character in the game, with a password you don't use anywhere else.</p></li></ol></section>`,
  classes: () => `<section><div class="head"><div><h1>Classes</h1><p>Open a class to see its skills and spells. <a href="#class-common">Common ones</a> can be learned by anyone.</p></div></div>
  ${G.classes.filter(c => !c.b).map(b => `<div class="kin"><div class="people">${G.classes.filter(c => c.n === b.n || c.b === b.n).map(c => `<a class="person" href="#class-${low(c.n)}"><div><h3>${c.n}</h3><p>${esc(c.d.split('. ')[0].replace(/\.$/, ''))}.</p></div></a>`).join('')}</div></div>`).join('')}</section>`,
  quests: () => `<section><div class="head"><div><h1>Quests</h1><p>Where each quest starts, and what you get for it.</p></div></div>${QUESTS.map(([g, h]) => `<h2 class="band">${h}</h2>${questTable(G.quests.filter(q => q.g === g), g === 'path' || g === 'dugon')}`).join('')}</section>`,
  areas: () => `<section><div class="head"><div><h1>Areas</h1><p>Open a place to see its monsters, shops and trainers.</p></div></div><h2 class="band">Places with monsters</h2>${areaTable(hunts)}<h2 class="band">Towns</h2>${areaTable(G.areas.filter(a => !a.l).sort(byName))}</section>`
};
/* The launcher is a file of the newest release on GitHub. Until there is one, the page says so instead of offering a broken link. */
const REPO = 'linguinyjo/chaos-linguiny', FILE = 'ChaosLauncher.exe', LATEST = `https://github.com/${REPO}/releases/latest/download/${FILE}`;
let launcher;   // asked once per visit
const offer = async () => {
  launcher ??= fetch(`https://api.github.com/repos/${REPO}/releases/latest`).then(async r => {
    if (r.status === 404) return null;
    if (!r.ok) return { url: LATEST };
    const f = (await r.json()).assets.find(x => x.name === FILE);
    return f ? { url: LATEST, mb: Math.round(f.size / 1e6) } : null;
  }).catch(() => ({ url: LATEST }));
  const l = await launcher, box = $('get');
  if (box) box.innerHTML = l ? `<a class="download" href="${l.url}">Download for Windows</a>${l.mb ? `<p class="dim">${l.mb} MB</p>` : ''}` : '<p>The download isn\'t ready yet. Please come back soon.</p>';
};
const heads = html => [...html.matchAll(/data-h="([^"]+)"/g)].map(m => m[1]);
const gearPage = g => { const t = itemTables(g); return `<section class="split">${tree('equipment', gearGroups, g)}<div><h1>${g} equipment</h1><p class="lead">${g === 'Common' ? 'Any class can wear these.' : `Made for the ${g}. Common equipment fits every class.`} A lower AC is better: it means you take less damage.</p>${tools(heads(t))}${t}</div></section>`; };
const classPage = n => {
  const c = classOf[n], gear = [n, c?.b].find(g => gearGroups.includes(g)), t = abilities(c ? n : '');
  return `<section class="split">${tree('class', order, n)}<div><h1>${n}</h1><p class="lead">${c ? esc(c.d) : 'Skills and spells that anyone can learn, whatever their class.'}</p>
  ${c ? `<p class="dim" style="margin-top:10px">${c.b ? `An advanced path for a level 50 ${c.b}. You start again at circle 1 and keep your ${c.b} abilities.${c.q ? ' Finding the right teacher is up to you.' : ''}` : 'Chosen at the Temple of Paths in Mileth.'}</p>` : ''}
  ${gear ? `<a class="more" href="#equipment-${low(gear)}">See ${gear} equipment</a>` : ''}${tools(heads(t))}${t}</div></section>`;
};
const areaPage = a => {
  const m = G.monsters.filter(x => x.a === a.k), road = k => `<a href="#area-${k}">${esc(areaOf[k].n)}</a>`;
  return `<section style="padding-bottom:0"><div class="place"><div><h1>${esc(a.n)}</h1><p class="lead">${esc(a.d)}</p></div>
  <dl>${a.l || a.only ? `<div><dt>Who may enter</dt><dd>${entry(a)}</dd></div>` : ''}${a.walk.length ? `<div><dt>On foot</dt><dd class="roads">${a.walk.map(road).join('')}</dd></div>` : ''}${a.map.length ? `<div><dt>By the world map</dt><dd class="roads">${a.map.map(road).join('')}</dd></div>` : ''}</dl></div></section>
  ${a.shops.length || m.length ? `<section>${a.shops.length ? `<h2 class="band">Shops and trainers</h2>${table([['Name', s => esc(s[0])], ['Place', s => esc(s[1])], ['What they do', s => esc(cap(s[2])), 'wide']], a.shops, s => s[0])}` : ''}${m.length ? `<h2 class="band">Monsters</h2><p class="dim" style="margin-bottom:16px">Monsters with a random element get a new one each time they appear. Fire is strong against wind, wind against earth, earth against water, and water against fire. Light and darkness hurt each other the most.</p>${beastTable(m)}` : ''}</section>` : ''}`;
};

/* ---------- moving around ---------- */
const useLevel = () => {
  const max = Number(upTo) || Infinity, blocks = [...page.querySelectorAll('.block')];
  blocks.forEach(b => { const rows = [...b.querySelectorAll('tr[data-lv]')]; rows.forEach(r => r.hidden = circle(+r.dataset.lv) > max); b.hidden = rows.every(r => r.hidden); });
  page.querySelectorAll('[data-jump]').forEach(j => j.hidden = blocks.find(b => b.dataset.h === j.dataset.jump).hidden);
  if ($('none')) $('none').hidden = blocks.some(b => !b.hidden);
};
/* a table that fits needs no sideways scrolling, so its headings can stay in view */
const fit = () => page.querySelectorAll('.scroll').forEach(s => { s.classList.remove('fits'); s.classList.toggle('fits', s.scrollWidth <= s.clientWidth); });
const bar = find.closest('.find');
const show = keep => {
  const h = location.hash.slice(1) || 'home', [kind, ...rest] = h.split('-'), tail = rest.join('-'), pick = list => list.find(g => low(g) === tail);
  const c = kind === 'class' && pick(order), a = kind === 'area' && areaOf[tail], g = kind === 'equipment' && (pick(gearGroups) || 'Common');
  if (mark) upTo = '';   // never hide the row someone searched for
  document.querySelector('header').append(bar);   // the one search box sits in the banner on the front page, else in the header
  page.innerHTML = c ? classPage(c) : a ? areaPage(a) : g ? gearPage(g) : (V[h] || V.home)();
  $('slot')?.append(bar); useLevel(); fit(); if ($('get')) offer();
  const tab = c ? 'classes' : a ? 'areas' : g ? 'equipment' : h;
  document.querySelectorAll('header nav a').forEach(x => x.hash === '#' + tab ? x.setAttribute('aria-current', 'page') : x.removeAttribute('aria-current'));
  const row = mark && [...page.querySelectorAll('tr[data-n]')].find(r => r.dataset.n === mark); mark = '';
  if (row) { row.classList.add('mark'); row.scrollIntoView({ block: 'center' }); } else if (!keep) scrollTo(0, 0);
  found.hidden = true;
};
document.addEventListener('click', e => {
  const a = e.target.closest('a[data-mark]');
  if (a) { mark = a.dataset.mark; if (location.hash === a.hash) { e.preventDefault(); show(); } }
  const s = e.target.closest('[data-sort]');
  if (s) {
    const th = s.closest('th'), at = th.cellIndex, up = th.getAttribute('aria-sort') !== 'ascending', body = th.closest('table').tBodies[0];
    /* a circle sorts by the level behind it, a price by its first number, everything else by its words; empty cells go last */
    const val = r => { const v = r.cells[at].querySelector('[data-v]'); if (v) return +v.dataset.v; const t = r.cells[at].textContent.trim(), n = th.className === 'num' ? parseFloat(t.replace(/,/g, '')) : NaN; return Number.isNaN(n) ? (th.className === 'num' || t === '–' ? '' : t) : n; };
    th.closest('tr').querySelectorAll('[aria-sort]').forEach(x => x.removeAttribute('aria-sort')); th.setAttribute('aria-sort', up ? 'ascending' : 'descending');
    body.append(...[...body.rows].map(r => [val(r), r]).sort(([a], [b]) => a === '' || b === '' ? (a === '') - (b === '') : (typeof a === 'number' ? a - b : a.localeCompare(b)) * (up ? 1 : -1)).map(x => x[1]));
  }
  const j = e.target.closest('[data-jump]');
  if (j) { const b = [...page.querySelectorAll('.block')].find(x => x.dataset.h === j.dataset.jump); scrollTo(0, b.getBoundingClientRect().top + scrollY - document.querySelector('header').offsetHeight - 14); }
  if (a) find.value = '';
  if (!e.target.closest('.find') || e.target.closest('#found a')) found.hidden = true;
});
find.addEventListener('input', () => {
  const q = low(find.value.trim()); if (found.hidden = q.length < 2) return;
  const row = (attr, n, t) => `<a ${attr}><span>${esc(n)}<small>${esc(t)}</small></span></a>`;
  const by = (l, f) => l.filter(x => low(x.n).includes(q)).sort((a, b) => low(a.n).indexOf(q) - low(b.n).indexOf(q)).slice(0, 5).map(f);
  found.innerHTML = [...by(G.classes, c => row(`href="#class-${low(c.n)}"`, c.n, 'Class')), ...by(G.areas, a => row(`href="#area-${a.k}"`, a.n, 'Area')),
    ...by(G.abilities, a => row(`href="#class-${low(a.c || 'Common')}" data-mark="${esc(a.n)}"`, a.n, `${cap(a.t)}, ${a.c || 'Common'}, ${low(needs(a.l))}`)),
    ...by(G.equipment, e => row(`href="#equipment-${low(groupsOf(e)[0])}" data-mark="${esc(e.n)}"`, e.n, `Equipment, ${groupsOf(e).join(', ')}, ${low(needs(e.l))}`)),
    ...by(G.quests, q => row(`href="#quests" data-mark="${esc(q.n)}"`, q.n, `Quest, ${low(needs(q.l, q.h))}`)),
    ...by(G.monsters, m => row(`href="#area-${m.a}" data-mark="${esc(m.n)}"`, m.n, `Monster in ${areaOf[m.a].n}, ${low(circles(...m.l))}`))].join('') || '<p>Nothing is called that.</p>';
});
find.closest('.find').addEventListener('keydown', e => { if (e.key === 'Escape') { found.hidden = true; find.focus(); } if (e.key === 'Enter' && e.target === find) found.querySelector('a')?.click(); });
page.addEventListener('change', e => { if (e.target.id === 'pick') location.hash = e.target.value; });
page.addEventListener('input', e => { if (e.target.id === 'level') { upTo = e.target.value; useLevel(); } });
addEventListener('resize', fit); document.fonts?.ready.then(fit);
addEventListener('hashchange', () => show());
show(true);
}
