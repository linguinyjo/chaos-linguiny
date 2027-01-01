{
const G = window.GUIDE, $ = id => document.getElementById(id), page = $('page'), find = $('find'), found = $('found');
const esc = v => String(v).replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const num = n => Number(n).toLocaleString('en-GB'), span = ([a, b]) => a === b ? num(a) : a < 0 || b < 0 ? `${num(a)} to ${num(b)}` : `${num(a)}–${num(b)}`;
const cap = s => s[0].toUpperCase() + s.slice(1), low = s => s.toLowerCase();
const areaOf = Object.fromEntries(G.areas.map(a => [a.k, a])), classOf = Object.fromEntries(G.classes.map(c => [c.n, c]));
const byName = (a, b) => a.n.localeCompare(b.n), hunts = G.areas.filter(a => a.l).sort(byName);
let mark = '', upTo = '';
/* icons share one picture, 20 in a row. Monsters and people have their own, shown at their real size unless they are very big */
document.documentElement.style.setProperty('--icons', `url("${G.icons}")`);
const icon = i => i >= 0 ? `<i class="ico" style="--x:${i % 20};--y:${Math.floor(i / 20)}"></i>` : '';
const beast = (b, max = 72) => { if (!b) return '<i class="beast"></i>'; const f = Math.min(1, max / b[1], max / b[2]); return `<i class="beast"><img src="art/beasts/${b[0]}.webp" alt="" loading="lazy" width="${Math.round(b[1] * f)}" height="${Math.round(b[2] * f)}"></i>`; };
const withPic = (pic, n) => `<span class="with">${pic}<span>${n}</span></span>`;
/* The guide speaks in circles, as the server defines them. Something that starts or ends partway through a circle names its level instead, never both. */
const STARTS = [1, 11, 41, 71, 99], circle = l => STARTS.filter(s => s <= l).length, lastOf = c => (STARTS[c] || 100) - 1;
const circles = (a, b = a) => circle(a) === circle(b) ? `Circle ${circle(a)}` : `Circles ${circle(a)}–${circle(b)}`;
const needs = (a, b) => STARTS.includes(a) && (!b || b === lastOf(circle(b))) ? circles(a, b || a) : b ? `Levels ${a}–${b}` : `Level ${a}`;
const needCell = (a, b) => `<span data-v="${a}">${needs(a, b)}</span>`;

/* Widths by heading, the same in every table, so the columns of a page line up. The column without a width takes what is left. */
const WIDE = { Name: '17%', Level: '6em', Stats: '8.6em', Mana: '5em', Lines: '4.8em', 'Required skills': '12%', 'Required items': '13%', 'Learned from': '11%', Cooldown: '6.6em',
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
  ['Name', a => withPic(icon(a.ic), esc(a.n))], ['Level', a => needCell(a.l), 'n'],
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
  ['Name', e => withPic(icon(e.ic), esc(e.n))], ['Level', e => needCell(e.l), 'n'], ['Effect', effect, 'wide'], ['Type', e => e.k], ['Worn by', e => ({ M: 'Men', F: 'Women' })[e.g] || ''],
  ['Needs', e => ({ Staff: 'Staff Mastery', Bow: 'Archery', Harp: 'Instrumental' })[e.k] || (e.nm ? 'Not for monks' : '')], ['Price', e => e.p ? num(e.p) : '<span class="dim">Not sold</span>', 'num'], ['Where to get it', where, 'wide']
], l))).join('');
const fold = (l, n, what) => l.length > n ? `<details><summary>${l.length} ${what}</summary>${l.join(', ')}</details>` : l.join(', ');
const HUE = { fire: '#d2553d', water: '#4a86b8', wind: '#8fae7c', earth: '#a9793f', light: '#e0c050', darkness: '#6d5a80' };
const beastTable = rows => table([
  ['Name', m => withPic(beast(m.b), esc(m.n))], ['Level', m => `<span data-v="${m.l[0]}">${circles(...m.l)}</span>`, 'n'], ['Maps', m => fold(m.m.map(esc), 3, 'maps')],
  ['HP', m => span(m.hp), 'num'], ['AC', m => span(m.ac), 'num'], ['Exp', m => span(m.xp), 'num'], ['Element', m => m.e === 'none' ? '' : m.e === 'random' ? 'Random' : `<span class="el" style="--e:${HUE[m.e] || 'gray'}">${cap(m.e)}</span>`], ['Attacks first', m => m.ag ? 'Yes' : 'No'],
  ['Drops', m => fold(m.dr.map(([i, c]) => `${itemLink(i)} <span class="dim">${c}</span>`), 4, 'items'), 'wide'],
  ['Spells', m => fold(m.sp.map(esc), 4, 'spells')]
], rows, r => r.n, false);
const entry = a => a.only ? `${a.only}s only` : a.gate ? (a.gate[1] ? needs(...a.gate) : `${needs(a.gate[0])} and up`) : 'Everyone';
const areaTable = rows => table([['Name', a => `<a href="#area-${a.k}">${esc(a.n)}</a>`], ['Description', a => esc(a.d), 'wide'], ['Who may enter', entry]], rows);

const questTable = (rows, cls) => table([
  ['Name', q => esc(q.n)], ['Level', q => needCell(q.l, q.h), 'n', '7.6em'],
  ['Start', q => q.w ? `${esc(q.w[0])}<br><a href="#area-${q.w[2]}">${esc(q.w[1])}</a>` : 'Someone you have to find'],
  ['What to do', q => esc(q.d), 'wide'], ...(cls ? [['Class', q => esc(q.c)]] : []), ['Reward', q => q.r.map(x => `<div>${(i => i >= 0 ? withPic(icon(i), itemLink(x)) : itemLink(x))(G.items[x.replace(/^\d+ /, '')] ?? -1)}</div>`).join('') || ' ', 'mid'],
  ['Again', q => q.again === null ? ' ' : q.again < 0 ? 'As often as you like' : q.again ? `Every ${q.again} hours` : 'Once']
], rows);
const QUESTS = [['start', 'Getting started'], ['more', 'Adventures'], ['dugon', 'The dugons of the monk'], ['path', 'Advanced paths']];

/* ---------- pages ---------- */
const person = c => `<a class="person" href="#class-${low(c.n)}"><h3>${c.n}</h3><p>${esc(c.d.split('. ')[0].replace(/\.$/, ''))}.</p></a>`;
const V = {
  home: () => `<section class="hero"><div><h1>${esc(G.game)}</h1><p>The player's guide. Look something up, or pick a page.</p></div></section><section class="start"><div id="slot"></div>
  <nav class="doors" aria-label="Pages">${[['play', 'Play', 'Download the launcher and get started'], ['classes', 'Classes', 'Skills and spells, and who teaches them'], ['equipment', 'Equipment', 'What to wear, and where to get it'], ['areas', 'Areas', 'Monsters, drops, shops and trainers'], ['quests', 'Quests', 'Where they start, and what you get'], ['maps', 'Maps', 'Every place from above, with its people and ways out'], ['formulas', 'Formulas', 'Hit chance, damage, and experience for each level']].map(([k, n, d]) => `<a href="#${k}"><b>${n}</b>${d}</a>`).join('')}</nav></section>`,
  play: () => `<section><div class="head"><div><h1>Play</h1><p>You need a Windows 10 or 11 PC. The launcher sets up the game in its own folder and leaves your official Dark Ages as it is.</p></div></div>
  <ol class="steps"><li><h2>Install Dark Ages</h2><p>Our game needs the official Dark Ages, version 7.41. Get it from the <a href="https://www.darkages.com/download/download.html" rel="noopener">official download page</a>. If you have it already, go to step 2.</p></li>
  <li><h2>Download the launcher</h2><div id="get"><p class="dim">Looking for the download.</p></div></li>
  <li><h2>Start it</h2><p>Open ChaosLauncher.exe. Windows may say it protected your PC, because the launcher is new and not signed. Choose <b>More info</b>, then <b>Run anyway</b>.</p></li>
  <li><h2>Play</h2><p>The launcher finds Dark Ages, adds our art and lights up the Play button. If it can't find the game, choose its folder at the bottom of the window. Then create a character in the game, with a password you don't use anywhere else.</p></li></ol></section>`,
  classes: () => `<section><div class="head"><div><h1>Classes</h1><p>Open a class to see its skills and spells. <a href="#class-common">Common ones</a> can be learned by anyone.</p></div></div>
  ${G.classes.filter(c => !c.b).map(b => `<div class="kin">${person(b)}<div class="paths">${G.classes.filter(c => c.b === b.n).map(c => `<div>${person(c)}</div>`).join('')}</div></div>`).join('')}</section>`,
  quests: () => `<section><div class="head"><div><h1>Quests</h1><p>Where each quest starts, and what you get for it.</p></div></div>${QUESTS.map(([g, h]) => `<h2 class="band">${h}</h2>${questTable(G.quests.filter(q => q.g === g), g === 'path' || g === 'dugon')}`).join('')}</section>`,
  maps: () => `<section><div class="head"><div><h1>Maps</h1><p>Open a place to see its maps from above, with the people and the ways out. Some people are left off: finding them is part of a quest.</p></div></div>${mapList()}</section>`,
  formulas: () => formulas(),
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
  return `<section style="padding-bottom:0"><div class="place"><div><h1>${esc(a.n)}</h1><p class="lead">${esc(a.d)}</p>${roomsOf(a.k).length ? `<details class="rooms"><summary>Maps (${roomsOf(a.k).length})</summary><div class="roads">${roomsOf(a.k).map(r => mapLink(r.k)).join('')}</div></details>` : ''}</div>
  <dl>${a.l || a.only ? `<div><dt>Who may enter</dt><dd>${entry(a)}</dd></div>` : ''}${a.walk.length ? `<div><dt>On foot</dt><dd class="roads">${a.walk.map(road).join('')}</dd></div>` : ''}${a.map.length ? `<div><dt>By the world map</dt><dd class="roads">${a.map.map(road).join('')}</dd></div>` : ''}</dl></div></section>
  ${a.shops.length || m.length ? `<section>${a.shops.length ? `<h2 class="band">Shops and trainers</h2>${table([['Name', s => withPic(beast(s[3]), esc(s[0]))], ['Place', s => esc(s[1])], ['What they do', s => esc(cap(s[2])), 'wide']], a.shops, s => s[0])}` : ''}${m.length ? `<h2 class="band">Monsters</h2><p class="dim" style="margin-bottom:16px">Monsters with a random element get a new one each time they appear. Fire is strong against wind, wind against earth, earth against water, and water against fire. Light and darkness hurt each other the most.</p>${beastTable(m)}` : ''}</section>` : ''}`;
};

/* ---------- maps: drawn from above on a canvas. The tiles are in maps.js, fetched the first time a map is opened ---------- */
const placeOf = Object.fromEntries(G.places.map(p => [low(p.k), p])), roomsOf = k => G.places.filter(p => p.a === k);
const mapLink = (k, at) => `<a href="#map-${low(k)}"${at ? ` data-at="${at}"` : ''}>${esc(placeOf[low(k)].n)}</a>`;
const mapList = on => `<nav class="atlas" aria-label="Maps">${G.areas.map(a => [a, roomsOf(a.k)]).filter(x => x[1].length).sort((a, b) => byName(a[0], b[0])).map(([a, rooms]) => `<details${on?.a === a.k ? ' open' : ''}><summary>${esc(a.n)} <span class="dim">${rooms.length}</span></summary>${rooms.map(r => `<a href="#map-${low(r.k)}"${r === on ? ' aria-current="page"' : ''}>${esc(r.n)}</a>`).join('')}</details>`).join('')}</nav>`;
const mapPage = p => `<section class="split maps"><div><a class="back" href="#maps">All maps</a>${mapList(p)}</div><div><h1>${esc(p.n)}</h1><p class="lead"><a href="#area-${p.a}">${esc(areaOf[p.a].n)}</a> <span class="dim" id="size"></span></p>
  <div class="tools"><div class="jump"><button type="button" data-map="in">Zoom in</button><button type="button" data-map="out">Zoom out</button><button type="button" data-map="fit">Whole map</button><button type="button" data-map="turn" aria-pressed="${turned}">Game angle</button></div>
  <p class="key"><span style="--e:#d9534a">Person</span><span style="--e:#8a4fd0">Way out</span><span class="sq" style="--e:#6aa6d1">Water</span><span class="sq" style="--e:#b5763a">Door</span><span class="sq" style="--e:#4b4641">Wall</span></p></div>
  <div class="board"><canvas id="map" role="img" aria-label="Map of ${esc(p.n)}"></canvas><output id="tile"></output><p id="wait">Loading the map.</p></div><div class="sides" id="sides"></div></div></section>`;
let atlas, turned = true, landed = null, chart = null;
const openAtlas = () => atlas ??= new Promise((yes, no) => { const s = document.createElement('script'); s.src = G.atlas; s.onload = () => yes(Object.fromEntries(window.ATLAS.map(m => [m.k, m]))); s.onerror = () => { atlas = null; s.remove(); no(); }; document.head.append(s); });
/* ways out side by side to the same place are one crossing */
const crossings = m => { const out = []; for (const w of m.x) { const c = out.find(o => o.to === w[2] && o.t.some(t => Math.abs(t[0] - w[0]) + Math.abs(t[1] - w[1]) === 1)); c ? c.t.push(w) : out.push({ to: w[2], t: [w] }); } return out; };
const TILE = { '.': '#d9d2c3', '#': '#4b4641', '~': '#6aa6d1', D: '#b5763a' }, CELL = 8;
/* the game's pictures: a tile is 28 across, and the floor starts 512 down, less the empty rows cut off the top (m.i[1]) */
const ART = 28, FLOOR = 512;
const drawMap = async p => {
  const at = landed; landed = null; chart = null;
  let m; try { m = (await openAtlas())[p.k]; } catch { if ($('wait')) $('wait').textContent = 'The map did not load. Please reload the page.'; return; }
  const cv = $('map'); if (!cv || cv.dataset.k || placeOf[location.hash.slice(5)] !== p) return;   // someone moved on while it loaded
  cv.dataset.k = p.k; $('wait').remove(); $('size').textContent = `${m.w} × ${m.h} tiles`;
  const spot = (x, y) => `<button type="button" data-spot="${x},${y}">(${x}, ${y})</button>`, list = (h, l) => l.length ? `<div><h2>${h}</h2><ul>${l.map(x => `<li>${x}</li>`).join('')}</ul></div>` : '', monsters = m.m.map(n => beastLink(n, areaOf[p.a].n));
  $('sides').innerHTML = list('People', m.p.map(([x, y, n]) => `${esc(n)} ${spot(x, y)}`)) + list('Ways out', [...crossings(m).map(c => { const t = c.t[c.t.length >> 1]; return `${mapLink(c.to, `${t[3]},${t[4]}`)} ${spot(t[0], t[1])}`; }), ...m.o.slice(0, 1).map(([x, y]) => `The world map ${spot(x, y)}`)]) + list('Monsters', monsters)
    + (m.z ? '<p class="dim">The ways out of this floor are not shown. Finding them is up to you.</p>' : '');
  const c = cv.getContext('2d'), tip = $('tile'); let zoom = 1, px = 0, py = 0, mark = at && { x: at[0], y: at[1] }, tiles, art = null;
  const above = () => turned && m.i ? (FLOOR - m.i[1]) / ART * CELL : 0;   // walls and trees stand up above the floor
  const to = (x, y) => turned ? [(x - y) * CELL * zoom + px, (x + y) * CELL / 2 * zoom + py] : [x * CELL * zoom + px, y * CELL * zoom + py];
  const from = (sx, sy) => { const a = (sx - px) / zoom / CELL, b = (sy - py) / zoom / CELL; return turned ? [Math.floor(a / 2 + b), Math.floor(b - a / 2)] : [Math.floor(a), Math.floor(b)]; };
  const shape = (g, x, y) => { g.beginPath(); [[x, y], [x + 1, y], [x + 1, y + 1], [x, y + 1]].forEach(([a, b], i) => { const [u, v] = to(a, b); i ? g.lineTo(u, v) : g.moveTo(u, v); }); g.closePath(); };
  const full = () => turned ? [(m.w + m.h) * CELL, (m.w + m.h) * CELL / 2] : [m.w * CELL, m.h * CELL];
  const paint = () => {   // the floor once, then only scaled while moving
    const [w, h] = full(), keep = [zoom, px, py]; tiles = document.createElement('canvas'); tiles.width = w; tiles.height = h; const g = tiles.getContext('2d');
    [zoom, px, py] = [1, turned ? m.h * CELL : 0, 0];
    for (let y = 0; y < m.h; y++) for (let x = 0; x < m.w; x++) { const f = TILE[m.g[y * m.w + x]]; if (!f) continue; g.fillStyle = f; if (turned) { shape(g, x, y); g.fill(); g.strokeStyle = f; g.stroke(); } else g.fillRect(x * CELL, y * CELL, CELL, CELL); }
    [zoom, px, py] = keep;
  };
  const draw = () => {
    const r = devicePixelRatio || 1, W = cv.clientWidth, H = cv.clientHeight; if (cv.width !== Math.round(W * r) || cv.height !== Math.round(H * r)) { cv.width = Math.round(W * r); cv.height = Math.round(H * r); }
    c.setTransform(r, 0, 0, r, 0, 0); c.clearRect(0, 0, W, H); const [w, h] = full(), [ox, oy] = [px - (turned ? m.h * CELL * zoom : 0), py], real = turned && art;
    if (real) { c.imageSmoothingEnabled = true; c.imageSmoothingQuality = 'high'; c.drawImage(art, ox, oy - above() * zoom, w * zoom, w * zoom * art.naturalHeight / art.naturalWidth); }
    else { c.imageSmoothingEnabled = zoom < 1; c.drawImage(tiles, ox, oy, w * zoom, h * zoom); }
    page.querySelector('.key').classList.toggle('real', !!real);
    const dot = (x, y, f) => { const [u, v] = to(x + .5, y + .5); c.beginPath(); c.arc(u, v, Math.max(4, Math.min(9, CELL * zoom * .42)), 0, 7); c.fillStyle = f; c.fill(); c.lineWidth = 1.5; c.strokeStyle = '#fff'; c.stroke(); };
    [...m.x, ...m.o].forEach(([x, y]) => dot(x, y, '#8a4fd0')); m.p.forEach(([x, y]) => dot(x, y, '#d9534a'));
    if (mark) { const [u, v] = to(mark.x + .5, mark.y + .5); c.beginPath(); c.arc(u, v, Math.max(14, CELL * zoom), 0, 7); c.lineWidth = 6; c.strokeStyle = '#fff'; c.stroke(); c.lineWidth = 3; c.strokeStyle = '#c2185b'; c.stroke(); }
  };
  const look = () => { const W = cv.clientWidth, H = cv.clientHeight, [w, f] = full(), h = f + above(); zoom = Math.min(W / w, H / h) * .96; if (mark) zoom = Math.max(zoom, 1.5);
    if (mark) { px = py = 0; const [u, v] = to(mark.x + .5, mark.y + .5); px = W / 2 - u; py = H / 2 - v; } else { px = (W - w * zoom) / 2 + (turned ? m.h * CELL * zoom : 0); py = (H - h * zoom) / 2 + above() * zoom; } draw(); };
  const grow = (f, x = cv.clientWidth / 2, y = cv.clientHeight / 2) => { const z = Math.max(.15, Math.min(8, zoom * f)); px = x - (x - px) * z / zoom; py = y - (y - py) * z / zoom; zoom = z; draw(); };
  const near = (sx, sy) => { const d = ([x, y]) => { const [u, v] = to(x + .5, y + .5); return Math.hypot(u - sx, v - sy); }, hit = (l, t) => l.map(o => [d(o), t, o]), all = [...hit(m.p, 'p'), ...hit(m.x, 'x'), ...hit(m.o, 'o')].filter(o => o[0] < 12).sort((a, b) => a[0] - b[0]); return all[0]; };
  const say = (sx, sy) => { const [x, y] = from(sx, sy), n = near(sx, sy), t = n ? [n[2][0], n[2][1]] : [x, y]; cv.style.cursor = n && n[1] === 'x' ? 'pointer' : 'grab';
    tip.textContent = t[0] < 0 || t[1] < 0 || t[0] >= m.w || t[1] >= m.h ? '' : `(${t[0]}, ${t[1]})${n ? ` ${n[1] === 'p' ? n[2][2] : n[1] === 'o' ? 'The world map' : `To ${placeOf[low(n[2][2])].n}`}` : ''}`; };
  /* one finger or the mouse moves the map, two fingers zoom */
  const down = new Map(); let moved = 0;
  const pos = e => { const b = cv.getBoundingClientRect(); return [e.clientX - b.left, e.clientY - b.top]; };
  cv.addEventListener('pointerdown', e => { cv.setPointerCapture(e.pointerId); if (!down.size) moved = 0; down.set(e.pointerId, pos(e)); });
  cv.addEventListener('pointermove', e => { const q = pos(e), was = down.get(e.pointerId); if (!was) return say(...q);
    if (down.size === 2) { const other = [...down].find(([k]) => k !== e.pointerId)[1], a = Math.hypot(was[0] - other[0], was[1] - other[1]), b = Math.hypot(q[0] - other[0], q[1] - other[1]); moved = 99; if (a > 0) grow(b / a, (q[0] + other[0]) / 2, (q[1] + other[1]) / 2); }
    else { moved += Math.hypot(q[0] - was[0], q[1] - was[1]); px += q[0] - was[0]; py += q[1] - was[1]; draw(); } down.set(e.pointerId, q); });
  const up = e => { const q = down.get(e.pointerId); down.delete(e.pointerId); if (!q || e.type === 'pointercancel' || moved > 6) return; say(...q); const n = near(...q); if (n && n[1] === 'x') { landed = [n[2][3], n[2][4]]; location.hash = `map-${low(n[2][2])}`; } };
  cv.addEventListener('pointerup', up); cv.addEventListener('pointercancel', up); cv.addEventListener('pointerleave', () => { if (!down.size) tip.textContent = ''; });
  cv.addEventListener('wheel', e => { e.preventDefault(); grow(e.deltaY < 0 ? 1.2 : 1 / 1.2, ...pos(e)); }, { passive: false });
  chart = { in: () => grow(1.4), out: () => grow(1 / 1.4), fit: () => { mark = null; look(); }, turn: () => { turned = !turned; paint(); look(); }, spot: (x, y) => { mark = { x, y }; look(); cv.scrollIntoView({ block: 'nearest' }); }, draw };
  paint(); look();
  if (m.i) { const im = new Image(); im.onload = () => { art = im; if ($('map') === cv) draw(); }; im.src = 'art/maps/' + m.i[0]; }
};

/* ---------- formulas: the numbers come from the server's code (G.rules), the words describe it ---------- */
const plainTable = (heads, rows) => `<div class="scroll"><table class="sums"><thead><tr>${heads.map((h, i) => `<th scope="col"${i ? ' class="num"' : ''}>${h}</th>`).join('')}</tr></thead><tbody>${rows.map(r => `<tr>${r.map((v, i) => i ? `<td class="num">${v}</td>` : `<th scope="row">${v}</th>`).join('')}</tr>`).join('')}</tbody></table></div>`;
const rule = (h, t) => `<div class="block rule" data-h="${h}"><h2 class="band">${h}</h2>${t}</div>`, sum = t => `<p class="sum">${t}</p>`;
const accuracy = l => Math.min(l, 41) * 1.5 + Math.max(0, Math.min(l, 70) - 41) * 1.75 + Math.max(0, l - 70) * 2, spellHit = (hit, mr) => Math.round(100 * (1 - Math.max(0, mr - hit * 1.75) / 70));
const formulas = () => {
  const R = G.rules, kinds = ['None', 'Fire', 'Water', 'Wind', 'Earth', 'Light', 'Darkness']; let total = 0;
  const exp = R.tnl.map((n, i) => { const before = total; total += n; return [i + 1, num(n), num(before)]; }); exp.push([99, '–', num(total)]);
  const parts = [
    rule('Hitting with assails', `<p>Every assail rolls to hit. Your accuracy is compared with what the monster's level asks for. All the assails of one swing share the same roll, so they hit or miss together.</p>${sum('Accuracy = your level + Dex + 2 × Hit')}
      <ul><li>With exactly the accuracy a monster asks for, you hit 90% of the time. Each point above or below that is worth 1%.</li><li>Your level only counts up to the monster's level. Being a higher level than the monster adds nothing.</li><li>There is no lowest chance. Against a monster far above you, you can miss every time.</li><li>Other skills don't roll: they always hit what they reach. So do the attacks of monsters. Only a Disciple's Shadow Discipline can dodge.</li></ul>
      ${plainTable(['Monster level', 'Accuracy for 90%', 'Dex + 2 × Hit at the same level'], [10, 20, 30, 41, 50, 60, 70, 80, 90, 99].map(l => [l, num(accuracy(l)), num(Math.ceil(accuracy(l) - l))]))}`),
    rule('Landing spells', `<p>Attack spells and curses can be resisted. The chance depends on the monster's magic resistance, and Hit from your gear works against it. Each point of Hit cancels 1.75 magic resistance. Hit counts up to 40, magic resistance up to 70.</p>
      ${plainTable(['Magic resistance', 'No Hit', '5 Hit', '10 Hit', '20 Hit', '30 Hit', '40 Hit'], [0, 10, 20, 30, 50, 70].map(mr => [mr, ...[0, 5, 10, 20, 30, 40].map(h => `${spellHit(h, mr)}%`)]))}
      <ul><li>Sleep, blind, slow, root and fas nadur spells can't be resisted.</li><li>Beag seun, seun and mor seun never land more than 75% of the time.</li><li>A monster's attack spells and curses against you work more simply: your magic resistance is your chance to resist, up to 70%.</li><li>A resisted spell still costs its mana.</li></ul>`),
    rule('Assail damage', `<p>Your first assail works like this. Strength helps twice: it adds a little by itself, and it makes your weapon count for more.</p>${sum('3 + half your Str + your weapon attack, raised by 1% for each Str')}
      <p>The result is then multiplied, in this order:</p><ol><li><b>Skill level:</b> +0.5% for each level, so +50% at level 100.</li><li><b>Damage</b> on your gear: +1% for each point.</li><li><b>Position:</b> × 1.25 from the side and × 1.5 from behind, or × 2 from behind for an Assassin with Backstab.</li><li><b>Sleep:</b> × 2 on a sleeping target. The hit wakes it.</li><li><b>AC</b> and <b>elements</b>, explained below.</li></ol>
      <p>The extra assails a Warrior learns are weaker: 3 + Str ÷ 4, and 20% to 40% of the weapon attack. Bows, suriguns and a Rogue's Slice use Dex instead of Str. A Monk without a weapon or shield gets a bonus for bare fists, which also grows with Str.</p>
      <p class="example"><b>Example.</b> 50 Str, a weapon with 76 attack, assail level 40, +10 Damage, from behind. 50 Str raises the 76 to 114, so 3 + 25 + 114 = 142. Skill level makes it 170, Damage 187, and the position 280.</p>`),
    rule('Skill and spell damage', `<p>Three parts are added together:</p><ol><li><b>Base damage.</b> Every skill and spell has its own.</li><li><b>Your stat</b>, times a number that belongs to the skill or spell. Wizard spells use Int.</li><li><b>Your attack</b>, raised by your stat. Skills use weapon attack, which grows by 0.5% for each point. Spells use magic attack, which grows by 1% for each point, so 60 Int makes it count 60% more. Monsters only get 0.5%. Many spells then multiply this part: beag spells by only 0.5, stronger ones by up to 3.</li></ol>
      <p class="example"><b>Example.</b> Srad has 150 base damage, counts Int 3 times and magic attack 1.5 times. With 60 Int and 100 magic attack: 150 + 60 × 3 + 160 × 1.5 = 570. The 160 is your 100 magic attack, raised by 60%.</p>
      <p>After that come ability level, Damage, sleep, AC and elements, as for assails. Position only matters for skills, not for spells.</p>`),
    rule('AC', `<p>Lower is better. Each point of AC changes the damage you take by 1%, and it works the same way for monsters.</p>${plainTable(['AC', 'Damage taken'], [50, 20, 0, -20, -50, -90].map(a => [a, `${100 + a}%`]))}<p>A player's AC stops counting at −90, and a monster's at −99. You gain 1 AC every third level.</p>`),
    rule('Elements', `<p>Your necklace decides the element of your attacks, and your belt the element you defend with. Spells with their own element use that instead. Damage is multiplied by this number:</p>${plainTable(['Attack', ...kinds.map(k => k === 'None' ? 'No element' : k)], R.elements.map((r, i) => [kinds[i] === 'None' ? 'No element' : kinds[i], ...r.map(v => `<span class="${v > 1 ? 'good' : v < 1 ? 'dim' : ''}">${v.toFixed(2)}</span>`)]))}
      <p>The columns are the element of the one being hit. Attacking without an element is always weak, so wear a necklace. The fas nadur spells widen the gap: beag fas nadur makes strong elements 0.20 stronger and weak ones 0.20 weaker. Fas nadur does the same by 0.30, and mor fas nadur by 0.40. They leave 1.00 alone.</p>`),
    rule('Healing', `${sum('base + Wis × the spell\'s own number + magic attack × the spell\'s own number')}<p>Then +0.5% for each level of the spell, so +50% at level 100. AC, elements and magic resistance don't change healing.</p>`),
    rule('Experience from monsters', `<p>A monster's experience is listed on its area page. Two things can lower it.</p><ul><li><b>Your level.</b> You get all of it up to 6 levels above the monster, then 10% less for each level more, and almost nothing from 16 levels above. In a group, the highest level counts. Monsters above level 80 always give everything.</li><li><b>Your group.</b> Everyone nearby gets a share, and a bigger group means a smaller share each. If two members are 20 or more levels apart, nobody gets more than 1 experience.</li></ul>
      ${plainTable(['Players nearby', 'Each one gets'], R.group.map((d, i) => [i + 1, `${100 - d}%`]))}`),
    rule('Experience for each level', `<p>Your first class goes up to level 50. An advanced class starts again at level 1, needs the same amounts, and goes up to level 99.</p><details class="long"><summary>Show all 99 levels</summary>${plainTable(['Level', 'To the next level', 'Total to get here'], exp)}</details>`),
    rule('Going up a level', `<ul><li><b>2 stat points</b> to spend as you like.</li><li><b>HP:</b> 21 to 40, plus 50 × Con ÷ (level + 1). At most 99 up to level 4, and 199 after that.</li><li><b>MP:</b> 21 to 40, plus 25 × Wis ÷ (level + 1). At most 99.</li><li><b>AC:</b> 1 better every third level.</li><li><b>Carrying:</b> you can carry 40 + half your level + Str.</li></ul><p>Con and Wis count for the HP and MP of the levels you gain from then on, not for levels you already have. Bonuses from gear don't count for this.</p>`),
    rule('Recovering HP and MP', `<p>Every 18 seconds you get back part of your HP and MP. Con raises the HP part from 10% to 20%, and Wis raises the MP part from 5% to 20%. Both reach 20% at 110 points. Con and Wis from your gear count too.</p><p>Regen on gear shortens the wait, and poison stops you recovering HP.</p>${plainTable(['Regen', 'Seconds between'], [0, 1, 2, 4, 6, 10, 15, 22, 30].map(r => [r, Math.max(5, Math.round(18 - Math.pow(r / 30, .6) * 13))]))}`),
    rule('Attack speed', `<p>You swing once a second. Attack speed shortens that: with +25% you swing every 0.8 seconds, and with +50% every 0.67 seconds. Slows from slaodach work the other way: a monster slowed by 20% needs 20% longer for each attack.</p>`),
    rule('Enchanting', `<p>Scrolls raise weapons and armor up to +16. Up to +${R.safe} nothing can go wrong. From +${R.safe + 1} on, a weapon succeeds ${R.chance[0]}% of the time and armor ${R.chance[1]}%, and a failure destroys the item. Gauntlets, greaves and shields count as armor.</p><p>What each + adds depends on the circle of the item:</p>
      ${plainTable(['Circle', 'Weapon: attack', 'Armor: HP and MP'], R.weapon.slice(0, 4).map((w, i) => [i + 1, `+${w}`, `+${R.armor[i]}`]))}<p>From +10 on, each + on a weapon adds twice as much. Staves get magic attack instead of attack.</p>`),
    rule('Dying and loot', `<ul><li>At 0 HP you fall, and friends have 20 seconds to revive you.</li><li>If nobody does, you drop everything you wear and carry, and your coins. For one hour, only you can pick it up. Coins in the bank are safe.</li><li>You don't lose experience.</li><li>What a monster drops belongs to whoever did the most damage, and their group, for 30 seconds.</li></ul>`)];
  const t = parts.join('');
  return `<section class="formulas"><div class="head"><div><h1>Formulas</h1><p>How the game works out hits, damage, experience and more.</p></div></div><div class="jump">${heads(t).map(h => `<button type="button" data-jump="${h}">${h}</button>`).join('')}</div>${t}</section>`;
};

/* ---------- moving around ---------- */
const useLevel = () => {
  const max = Number(upTo) || Infinity, blocks = [...page.querySelectorAll('.block:not(.rule)')]; if (!blocks.length) return;
  blocks.forEach(b => { const rows = [...b.querySelectorAll('tr[data-lv]')]; rows.forEach(r => r.hidden = circle(+r.dataset.lv) > max); b.hidden = rows.every(r => r.hidden); });
  page.querySelectorAll('[data-jump]').forEach(j => j.hidden = blocks.find(b => b.dataset.h === j.dataset.jump).hidden);
  if ($('none')) $('none').hidden = blocks.some(b => !b.hidden);
};
/* a table that fits needs no sideways scrolling, so its headings can stay in view */
const fit = () => page.querySelectorAll('.scroll').forEach(s => { s.classList.remove('fits'); s.classList.toggle('fits', s.scrollWidth <= s.clientWidth); });
const bar = find.closest('.find');
const show = keep => {
  const h = location.hash.slice(1) || 'home', [kind, ...rest] = h.split('-'), tail = rest.join('-'), pick = list => list.find(g => low(g) === tail);
  const c = kind === 'class' && pick(order), a = kind === 'area' && areaOf[tail], p = kind === 'map' && placeOf[tail], g = kind === 'equipment' && (pick(gearGroups) || 'Common');
  if (mark) upTo = '';   // never hide the row someone searched for
  document.querySelector('header').append(bar);   // the one search box sits in the banner on the front page, else in the header
  page.innerHTML = c ? classPage(c) : a ? areaPage(a) : p ? mapPage(p) : g ? gearPage(g) : (V[h] || V.home)();
  $('slot')?.append(bar); useLevel(); fit(); if ($('get')) offer(); if (p) { const on = page.querySelector('.atlas [aria-current]'), side = on.closest('.split > div'); side.scrollTop = on.closest('details').offsetTop - side.offsetTop - 40; if (on.offsetTop - side.offsetTop > side.scrollTop + side.clientHeight - 60) side.scrollTop = on.offsetTop - side.offsetTop - side.clientHeight / 2; drawMap(p); } else chart = null;
  const tab = c ? 'classes' : a ? 'areas' : p ? 'maps' : g ? 'equipment' : h;
  document.querySelectorAll('header nav a').forEach(x => x.hash === '#' + tab ? x.setAttribute('aria-current', 'page') : x.removeAttribute('aria-current'));
  const row = mark && [...page.querySelectorAll('tr[data-n]')].find(r => r.dataset.n === mark); mark = '';
  if (row) { row.classList.add('mark'); row.scrollIntoView({ block: 'center' }); } else if (!keep) scrollTo(0, 0);
  found.hidden = true;
};
document.addEventListener('click', e => {
  const way = e.target.closest('a[data-at]'), act = e.target.closest('[data-map]'), dot = e.target.closest('[data-spot]');
  if (way) landed = way.dataset.at.split(',').map(Number);
  if (act && chart) { chart[act.dataset.map](); if (act.dataset.map === 'turn') act.setAttribute('aria-pressed', turned); }
  if (dot && chart) chart.spot(...dot.dataset.spot.split(',').map(Number));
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
  const row = (attr, n, t, pic = '') => `<a ${attr}>${pic}<span>${esc(n)}<small>${esc(t)}</small></span></a>`;
  const by = (l, f) => l.filter(x => low(x.n).includes(q)).sort((a, b) => low(a.n).indexOf(q) - low(b.n).indexOf(q)).slice(0, 5).map(f);
  found.innerHTML = [...by(G.classes, c => row(`href="#class-${low(c.n)}"`, c.n, 'Class')), ...by(G.areas, a => row(`href="#area-${a.k}"`, a.n, 'Area')),
    ...by(G.places, p => row(`href="#map-${low(p.k)}"`, p.n, `Map, ${areaOf[p.a].n}`)),
    ...by(G.abilities, a => row(`href="#class-${low(a.c || 'Common')}" data-mark="${esc(a.n)}"`, a.n, `${cap(a.t)}, ${a.c || 'Common'}, ${low(needs(a.l))}`, icon(a.ic))),
    ...by(G.equipment, e => row(`href="#equipment-${low(groupsOf(e)[0])}" data-mark="${esc(e.n)}"`, e.n, `Equipment, ${groupsOf(e).join(', ')}, ${low(needs(e.l))}`, icon(e.ic))),
    ...by(G.quests, q => row(`href="#quests" data-mark="${esc(q.n)}"`, q.n, `Quest, ${low(needs(q.l, q.h))}`)),
    ...by(G.monsters, m => row(`href="#area-${m.a}" data-mark="${esc(m.n)}"`, m.n, `Monster in ${areaOf[m.a].n}, ${low(circles(...m.l))}`, beast(m.b, 40)))].join('') || '<p>Nothing is called that.</p>';
});
find.closest('.find').addEventListener('keydown', e => { if (e.key === 'Escape') { found.hidden = true; find.focus(); } if (e.key === 'Enter' && e.target === find) found.querySelector('a')?.click(); });
page.addEventListener('change', e => { if (e.target.id === 'pick') location.hash = e.target.value; });
page.addEventListener('input', e => { if (e.target.id === 'level') { upTo = e.target.value; useLevel(); } });
addEventListener('resize', () => { fit(); chart?.draw(); }); document.fonts?.ready.then(fit);
addEventListener('hashchange', () => show());
show(true);
}
