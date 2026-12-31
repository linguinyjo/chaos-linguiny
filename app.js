{
const G = window.GUIDE, $ = id => document.getElementById(id), page = $('page'), find = $('find'), found = $('found');
const esc = v => String(v).replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const num = n => Number(n).toLocaleString('en-GB'), span = ([a, b]) => a === b ? num(a) : `${num(a)} to ${num(b)}`;
const cap = s => s[0].toUpperCase() + s.slice(1), low = s => s.toLowerCase();
const areaOf = Object.fromEntries(G.areas.map(a => [a.k, a])), classOf = Object.fromEntries(G.classes.map(c => [c.n, c]));
const byName = (a, b) => a.n.localeCompare(b.n), hunts = G.areas.filter(a => a.l).sort(byName);
let mark = '';

/* cols: [heading, row => html, class of the cell]. The first column names the row. A column with nothing in it is left out. */
const table = (cols, rows, name = r => r.n) => {
  const body = rows.map(r => cols.map(c => c[1](r))), use = cols.map((c, i) => i).filter(i => body.some(b => b[i] !== ''));
  const plain = h => h.replace(/<small>.*/, '');
  return `<div class="scroll"><table class="data"><thead><tr>${use.map(i => `<th scope="col">${cols[i][0]}</th>`).join('')}</tr></thead><tbody>${rows.map((r, k) => `<tr data-n="${esc(name(r))}">${use.map(i => i ? `<td class="${cols[i][2] || ''}" data-l="${plain(cols[i][0])}">${body[k][i] === '' ? 'None' : body[k][i]}</td>` : `<th scope="row">${body[k][0]}</th>`).join('')}</tr>`).join('')}</tbody></table></div>`;
};

/* ---------- which list something belongs to: Common or a class ---------- */
const STAFF = ['Priest', 'Wizard', 'Druid'];
const groupsOf = e => e.k === 'Staff' ? STAFF : [e.c || 'Common'];
const order = ['Common', ...G.classes.map(c => c.n)], gearGroups = order.filter(g => G.equipment.some(e => groupsOf(e).includes(g)));
/* one column per first class, with its advanced classes underneath */
const tabs = (kind, list, on) => {
  const tab = (g, cls = '') => `<a class="${cls}" href="#${kind}-${low(g)}"${g === on ? ' aria-current="page"' : ''}>${g}</a>`;
  return `<nav class="tabs" aria-label="Common or class">${tab('Common', 'first')}<div class="tree">${G.classes.filter(c => !c.b).map(b => {
    const adv = G.classes.filter(c => c.b === b.n && list.includes(c.n));
    return `<div>${tab(b.n, 'first')}${adv.length ? `<div class="under">${adv.map(c => tab(c.n)).join('')}</div>` : ''}</div>`; }).join('')}</div></nav>`;
};
const itemLink = n => { const e = G.equipment.find(x => x.n === n); return e ? `<a href="#equipment-${low(groupsOf(e)[0])}" data-mark="${esc(n)}">${esc(n)}</a>` : esc(n); };
const areaKey = Object.fromEntries(G.areas.map(a => [a.n, a.k]));
const beastLink = (n, area) => `<a href="#area-${areaKey[area]}" data-mark="${esc(n)}">${esc(n)}</a>`;

/* ---------- tables ---------- */
const abilityTable = (rows, spells) => table([
  ['Name', a => esc(a.n)], ['Level', a => a.l],
  ['Stats<small>Str Int Wis Con Dex</small>', a => a.r ? a.r.join(' ') : '', 'n'],
  ['Description', a => esc(a.d), 'wide'],
  ...(spells ? [['Mana', a => a.mp || '0'], ['Lines', a => a.cl || '0']] : []),
  ['Required skills', a => a.pr.map(esc).join(', ') || (spells ? '' : 'None')],
  ['Required items', a => [a.g ? `${num(a.g)} coins` : '', ...a.it.map(esc)].filter(Boolean).join(', ')],
  ['Learned from', a => a.w.map(esc).join(', ')], ['Cooldown', a => `${a.cd}s`]
], rows);
const abilities = c => ['skill', 'spell'].map(t => [t, G.abilities.filter(a => a.t === t && a.c === c)]).filter(x => x[1].length).map(([t, l]) => `<h2 class="band">${cap(t)}s</h2>${abilityTable(l, t === 'spell')}`).join('');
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
const itemTables = g => Object.keys(PLURAL).map(s => [s, G.equipment.filter(e => e.s === s && groupsOf(e).includes(g))]).filter(x => x[1].length).map(([s, l]) => `<h2 class="band">${PLURAL[s]}</h2>${table([
  ['Name', e => esc(e.n)], ['Level', e => e.l], ['Type', e => e.k], ['Worn by', e => ({ M: 'Men', F: 'Women' })[e.g] || ''], ['Effect', effect, 'wide'],
  ['Needs', e => ({ Staff: 'Staff Mastery', Bow: 'Archery', Harp: 'Instrumental' })[e.k] || (e.nm ? 'Not for monks' : '')], ['Price', e => e.p ? `${num(e.p)} coins` : 'Not sold'], ['Where to get it', where, 'wide']
], l)}`).join('');
const fold = (l, n, what) => l.length > n ? `<details><summary>${l.length} ${what}</summary>${l.join(', ')}</details>` : l.join(', ');
const beastTable = rows => table([
  ['Name', m => esc(m.n)], ['Level', m => span(m.l)], ['Maps', m => fold(m.m.map(esc), 3, 'maps')],
  ['HP', m => span(m.hp)], ['AC', m => span(m.ac)], ['Exp', m => span(m.xp)], ['Element', m => ({ random: 'Random', none: 'None' })[m.e] || cap(m.e)], ['Attacks first', m => m.ag ? 'Yes' : 'No'],
  ['Drops', m => fold(m.dr.map(([i, c]) => `${itemLink(i)} (${c})`), 4, 'items'), 'wide'],
  ['Spells', m => fold(m.sp.map(esc), 4, 'spells')]
], rows);
const entry = a => a.gate ? (a.gate[1] ? `Levels ${a.gate[0]} to ${a.gate[1]}` : `Level ${a.gate[0]} and up`) : 'Everyone';
const areaTable = rows => table([['Name', a => `<a href="#area-${a.k}">${esc(a.n)}</a>`], ['Description', a => esc(a.d), 'wide'], ['Who may enter', entry]], rows);

const questTable = (rows, cls) => table([
  ['Name', q => esc(q.n)], ['Level', q => q.h ? `${q.l} to ${q.h}` : q.l], ...(cls ? [['Class', q => esc(q.c)]] : []),
  ['Start', q => q.w ? `${esc(q.w[0])}<br><a href="#area-${q.w[2]}">${esc(q.w[1])}</a>` : 'Someone you have to find'],
  ['What to do', q => esc(q.d), 'wide'], ['Reward', q => q.r.map(x => `<div>${itemLink(x)}</div>`).join('') || ' '],
  ['Again', q => q.again === null ? ' ' : q.again < 0 ? 'As often as you like' : q.again ? `Every ${q.again} hours` : 'Once']
], rows);
const QUESTS = [['start', 'Getting started'], ['more', 'Adventures'], ['dugon', 'The dugons of the monk'], ['path', 'Advanced paths']];

/* ---------- pages ---------- */
const V = {
  home: () => `<section class="hero"><div><h1>${esc(G.game)}</h1><p>A player's guide to the classes, magic, gear, monsters and places of the world.</p><div class="btns"><a class="btn" href="#classes">Choose a class</a><a class="btn two" href="#areas">See the world</a></div></div></section>
  <section class="alt"><div class="head"><div><h2>Five paths, ten callings</h2><p>Pick one of five classes at the Temple of Paths in Mileth. From level 50 you can take one of its two advanced paths.</p></div></div>
  <div class="paths">${G.classes.filter(c => !c.b).map(b => `<div class="path"><a href="#class-${low(b.n)}">${b.n}</a><div>${G.classes.filter(c => c.b === b.n).map(c => `<a href="#class-${low(c.n)}">${c.n}</a>`).join('')}</div></div>`).join('')}</div></section>
  <section><div class="head"><h2>Your first days</h2></div><ol class="steps">
  <li><h3>Wake in the Dream Meadow</h3><p>A few short lessons teach you to walk, fight and cast. Finish them before you follow the path to Mileth.</p></li>
  <li><h3>Train in Mileth</h3><p>Speak to Riona in the Mileth Inn. Her training quest opens the way to a class.</p></li>
  <li><h3>Choose your class</h3><p>Go to the Temple of Paths. Then visit your trainer, and take your first fights to the Mileth Crypt.</p></li>
  <li><h3>Begin again at 50</h3><p>An advanced path starts you over at level 1. You keep what your first class taught you, and climb to 99.</p></li></ol></section>`,
  classes: () => `<section><div class="head"><div><h1>Classes</h1><p>Open a class to see its skills and spells. <a href="#class-common">Common ones</a> can be learned by anyone.</p></div></div>
  ${G.classes.filter(c => !c.b).map(b => `<div class="kin"><h2>${b.n}</h2><div class="people">${G.classes.filter(c => c.n === b.n || c.b === b.n).map(c => `<a class="person" href="#class-${low(c.n)}"><div><h3>${c.n}</h3><p>${esc(c.d.split('. ')[0].replace(/\.$/, ''))}.</p></div></a>`).join('')}</div></div>`).join('')}</section>`,
  quests: () => `<section><div class="head"><div><h1>Quests</h1><p>Where each quest starts, and what you get for it.</p></div></div>${QUESTS.map(([g, h]) => `<h2 class="band">${h}</h2>${questTable(G.quests.filter(q => q.g === g), g === 'path' || g === 'dugon')}`).join('')}</section>`,
  areas: () => `<section><div class="head"><div><h1>Areas</h1><p>Open a place to see its monsters, shops and trainers.</p></div></div><h2 class="band">Places with monsters</h2>${areaTable(hunts)}<h2 class="band">Towns and quiet places</h2>${areaTable(G.areas.filter(a => !a.l).sort(byName))}</section>`
};
const gearPage = g => `<section><div class="head"><div><h1>${g} equipment</h1><p>${g === 'Common' ? 'Any class can wear these.' : `Made for the ${g}. Common equipment fits every class.`} A lower AC is better: it means you take less damage.</p></div></div>${tabs('equipment', gearGroups, g)}${itemTables(g)}</section>`;
const classPage = n => {
  const c = classOf[n], gear = [n, c?.b].find(g => gearGroups.includes(g));
  return `<section class="alt"><h1>${n}</h1><p style="margin:14px 0 20px;font-size:18px">${c ? esc(c.d) : 'Skills and spells that anyone can learn, whatever their class.'}</p>
  ${c ? `<p class="dim" style="margin-bottom:20px">${c.b ? `An advanced path for a ${c.b} of level 50. You start again at level 1 and keep your ${c.b} abilities.${c.q ? ' Finding the right teacher is up to you.' : ''}` : 'Chosen at the Temple of Paths in Mileth.'}</p>` : ''}
  <div class="btns">${c?.b ? `<a class="btn two" href="#class-${low(c.b)}">${c.b} skills and spells</a>` : ''}${gear ? `<a class="btn two" href="#equipment-${low(gear)}">${gear} equipment</a>` : ''}</div></section>
  <section>${tabs('class', order, n)}${abilities(c ? n : '')}</section>`;
};
const areaPage = a => {
  const m = G.monsters.filter(x => x.a === a.k), road = k => `<a href="#area-${k}">${esc(areaOf[k].n)}</a>`;
  return `<section class="alt"><div class="place"><div><h1>${esc(a.n)}</h1><p style="margin-top:14px;font-size:18px">${esc(a.d)}</p></div>
  <dl>${a.l ? `<div><dt>Who may enter</dt><dd>${entry(a)}</dd></div>` : ''}${a.walk.length ? `<div><dt>On foot</dt><dd class="roads">${a.walk.map(road).join('')}</dd></div>` : ''}${a.map.length ? `<div><dt>By the world map</dt><dd class="roads">${a.map.map(road).join('')}</dd></div>` : ''}</dl></div></section>
  ${a.shops.length || m.length ? `<section>${a.shops.length ? `<h2 class="band">Shops and trainers</h2>${table([['Name', s => esc(s[0])], ['Place', s => esc(s[1])], ['What they do', s => esc(cap(s[2])), 'wide']], a.shops, s => s[0])}` : ''}${m.length ? `<h2 class="band">Monsters</h2><p class="dim" style="margin-bottom:16px">Monsters with a random element get a new one each time they appear. Fire is strong against wind, wind against earth, earth against water, and water against fire. Light and darkness hurt each other the most.</p>${beastTable(m)}` : ''}</section>` : ''}`;
};

/* ---------- moving around ---------- */
const show = keep => {
  const h = location.hash.slice(1) || 'home', [kind, ...rest] = h.split('-'), tail = rest.join('-'), pick = list => list.find(g => low(g) === tail);
  const c = kind === 'class' && pick(order), a = kind === 'area' && areaOf[tail], g = kind === 'equipment' && (pick(gearGroups) || 'Common');
  page.innerHTML = c ? classPage(c) : a ? areaPage(a) : g ? gearPage(g) : (V[h] || V.home)();
  const tab = c ? 'classes' : a ? 'areas' : g ? 'equipment' : h;
  document.querySelectorAll('header nav a').forEach(x => x.hash === '#' + tab ? x.setAttribute('aria-current', 'page') : x.removeAttribute('aria-current'));
  const row = mark && [...page.querySelectorAll('tr[data-n]')].find(r => r.dataset.n === mark); mark = '';
  if (row) { row.classList.add('mark'); row.scrollIntoView({ block: 'center' }); } else if (!keep) scrollTo(0, 0);
  found.hidden = true;
};
document.addEventListener('click', e => {
  const a = e.target.closest('a[data-mark]');
  if (a) { mark = a.dataset.mark; if (location.hash === a.hash) { e.preventDefault(); show(); } }
  if (a) find.value = '';
  if (!e.target.closest('.find') || e.target.closest('#found a')) found.hidden = true;
});
find.addEventListener('input', () => {
  const q = low(find.value.trim()); if (found.hidden = q.length < 2) return;
  const row = (attr, n, t) => `<a ${attr}><span>${esc(n)}<small>${esc(t)}</small></span></a>`;
  const by = (l, f) => l.filter(x => low(x.n).includes(q)).sort((a, b) => low(a.n).indexOf(q) - low(b.n).indexOf(q)).slice(0, 5).map(f);
  found.innerHTML = [...by(G.classes, c => row(`href="#class-${low(c.n)}"`, c.n, 'Class')), ...by(G.areas, a => row(`href="#area-${a.k}"`, a.n, 'Area')),
    ...by(G.abilities, a => row(`href="#class-${low(a.c || 'Common')}" data-mark="${esc(a.n)}"`, a.n, `${cap(a.t)}, ${a.c || 'Common'}, level ${a.l}`)),
    ...by(G.equipment, e => row(`href="#equipment-${low(groupsOf(e)[0])}" data-mark="${esc(e.n)}"`, e.n, `Equipment, ${groupsOf(e).join(', ')}, level ${e.l}`)),
    ...by(G.quests, q => row(`href="#quests" data-mark="${esc(q.n)}"`, q.n, `Quest, level ${q.h ? `${q.l} to ${q.h}` : q.l}`)),
    ...by(G.monsters, m => row(`href="#area-${m.a}" data-mark="${esc(m.n)}"`, m.n, `Monster in ${areaOf[m.a].n}, level ${span(m.l)}`))].join('') || '<p>Nothing is called that.</p>';
});
find.closest('.find').addEventListener('keydown', e => { if (e.key === 'Escape') { found.hidden = true; find.focus(); } if (e.key === 'Enter' && e.target === find) found.querySelector('a')?.click(); });
addEventListener('hashchange', () => show());
show(true);
}
