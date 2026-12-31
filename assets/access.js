// Demo 5, Access: fiber and power cables share the streets of a town. Plan the fiber, dig up streets, and see who stays online.
// Method of Bermudez Serna, Janardhanan, Doğan, Sharma, Mas-Machuca, ICTON 2025: plan both networks along the streets, break streets in random
// order, and compare the ITU-T protection types. The town, its cables and its numbers are made up and calculated here.
window.LAB.whenOpen(document.getElementById('demo-acc'), () => {
const $ = id => document.getElementById(id);
const cross = [[30, 40], [128, 30], [232, 44], [330, 28], [440, 40], [532, 30], [24, 118], [120, 112], [226, 126], [338, 108], [436, 124], [536, 112], [34, 204], [132, 196], [222, 210], [330, 200], [446, 206], [530, 196], [26, 292], [124, 284], [234, 296], [336, 284], [440, 296], [536, 286], [36, 376], [130, 370], [228, 380], [332, 368], [438, 380], [528, 372]];
const missing = '1-7 3-4 10-11 14-15 12-18 22-28 25-26 8-9 16-17 19-20 6-7'.split(' '), streets = [];
for (let i = 0; i < 30; i++) for (const j of [i % 6 < 5 && i + 1, i < 24 && i + 6]) if (j && !missing.includes(i + '-' + j)) streets.push([i, j]);
const size = streets.map(([a, b]) => Math.hypot(cross[a][0] - cross[b][0], cross[a][1] - cross[b][1]));
const offices = [13, 22], cabinets = [1, 9, 16, 20, 24], stations = [7, 15, 28, 5, 18];

// Shortest way along the streets from one crossing to all others, as lists of streets.
function ways(from, cost = size) {
  const d = cross.map(() => Infinity), prev = [], todo = new Set(cross.keys()); d[from] = 0;
  while (todo.size) { const u = [...todo].reduce((a, b) => d[b] < d[a] ? b : a); todo.delete(u); streets.forEach(([a, b], i) => { const v = a === u ? b : b === u ? a : -1; if (v >= 0 && d[u] + cost[i] < d[v] - 1e-9) { d[v] = d[u] + cost[i]; prev[v] = [u, i]; } }); }
  return { d, to(t) { const p = []; while (t !== from) { p.push(prev[t][1]); t = prev[t][0]; } return p; } };
}
const fromCab = cabinets.map(c => ways(c)), fromPow = stations.map(s => ways(s));
// The closest source for a house at share t of street e, or for a crossing.
const nearest = (src, ends) => src.flatMap((w, k) => ends.map(([n, extra]) => ({ k, len: w.d[n] + extra, n }))).sort((a, b) => a.len - b.len)[0];
const cable = (src, ends) => { const o = nearest(src, ends); return { k: o.k, path: src[o.k].to(o.n) }; };
const homes = streets.flatMap(([a, b], e) => [[.3, 1], [.7, -1]].map(([t, side]) => { const ends = [[a, t * size[e]], [b, (1 - t) * size[e]]]; return { e, t, side, fiber: cable(fromCab, ends), power: cable(fromPow, ends).path }; }));
const powerTo = n => cable(fromPow, [[n, 0]]).path, cabPower = cabinets.map(powerTo), officePower = offices.map(powerTo);
// Main fiber of each cabinet: one route, two routes to one office (Type A), or one route to each of two offices (Type B).
const main = { none: [], A: [], B: [] };
cabinets.forEach(c => { const one = ways(offices[0]).to(c), avoid = size.map((s, i) => one.includes(i) ? s + 5000 : s); main.none.push([one]); main.A.push([one, ways(offices[0], avoid).to(c)]); main.B.push([one, ways(offices[1], avoid).to(c)]); });
const km = k => main[k].flat(2).reduce((s, i) => s + size[i], 0) / 1000; // 100 units on the map are 100 m

// For each home: 'on', 'fiber' (no working route) or 'power' (it, its cabinet or every reachable office has no power).
function check(dug, prot, end) {
  const ok = p => !p.some(i => dug.has(i)), pow = offices.map((_, i) => ok(officePower[i])), cab = cabPower.map(ok);
  const route = main[prot].map(r => r.map(ok)), lit = route.map(r => r.some((x, j) => x && pow[prot === 'B' ? j : 0]));
  return homes.map(h => dug.has(h.e) || !ok(h.fiber.path) || !route[h.fiber.k].some(Boolean) ? 'fiber' : ok(h.power) && lit[h.fiber.k] && (end === 'home' || cab[h.fiber.k]) ? 'on' : 'power');
}
const orders = window.LAB.shuffles(2025, 200, streets.length), MAX = 8, memo = {};
// Average share of homes with service, and with an unbroken fiber, for 0 to MAX streets.
const curves = (prot, end) => memo[prot + end] ||= (() => { const on = [], fib = []; for (let n = 0; n <= MAX; n++) { let a = 0, b = 0; for (const o of orders) for (const s of check(new Set(o.slice(0, n)), prot, end)) { a += s === 'on'; b += s !== 'fiber'; } const all = orders.length * homes.length; on.push(100 * a / all); fib.push(100 * b / all); } return { on, fib }; })();

let prot = 'none', end = 'home', order = window.LAB.shuffles(263, 1, streets.length)[0], dug = new Set(order.slice(0, 2)), round = 263;
// Fiber runs on one side of the street, power on the other.
const beside = (e, off) => { const [[x1, y1], [x2, y2]] = streets[e].map(n => cross[n]), dx = -(y2 - y1) / size[e] * off, dy = (x2 - x1) / size[e] * off; return `M${(x1 + dx).toFixed(1)} ${(y1 + dy).toFixed(1)}L${(x2 + dx).toFixed(1)} ${(y2 + dy).toFixed(1)}`; };
const road = e => beside(e, 0), used = lists => [...new Set(lists.flat())], put = ([x, y]) => `transform="translate(${x} ${y})"`;
const branches = used(homes.map(h => [h.e, ...h.fiber.path])), wires = used([...homes.map(h => [h.e, ...h.power]), ...cabPower, ...officePower]);
$('acc-scene').innerHTML = `<svg viewBox="-14 -4 588 420" role="group" aria-label="Map of a small made-up town with its streets, homes, fiber and power cables"><rect x="-14" y="-4" width="588" height="420" fill="#dbe8dd"/>
<path d="${streets.map((_, e) => road(e)).join('')}" stroke="#fff" stroke-width="20" stroke-linecap="round"/><path class="wire-p" d="${wires.map(e => beside(e, -4.5)).join('')}"/><path class="wire-f" id="acc-branch" d="${branches.map(e => beside(e, 4)).join('')}"/><path class="wire-m" id="acc-main"/>
${streets.map(([a, b], e) => { const x = (cross[a][0] + cross[b][0]) / 2, y = (cross[a][1] + cross[b][1]) / 2; return `<g class="dig" data-e="${e}" tabindex="0" role="button" aria-label="Street ${e + 1}"><path class="hole" d="${road(e)}"/><path class="hit" d="${road(e)}"/><path class="cone" transform="translate(${x} ${y})" d="M-7 8 0-9 7 8z"/></g>`; }).join('')}
${homes.map(h => { const [[x1, y1], [x2, y2]] = streets[h.e].map(n => cross[n]), dx = -(y2 - y1) / size[h.e] * 19 * h.side, dy = (x2 - x1) / size[h.e] * 19 * h.side; return `<path class="house" ${put([(x1 + (x2 - x1) * h.t + dx).toFixed(1), (y1 + (y2 - y1) * h.t + dy).toFixed(1)])} d="M-8 8V-1L0-9 8-1V8z"/>`; }).join('')}
${stations.map(n => `<g ${put(cross[n])}><circle r="11" class="trafo"/><path d="M2-7-4 1H0L-2 7 4-1H0z" fill="#fff"/></g>`).join('')}${cabinets.map(n => `<rect class="cab" ${put(cross[n])} x="-9" y="-9" width="18" height="18" rx="3"/>`).join('')}
${offices.map((n, i) => `<g class="office" id="acc-of${i}" ${put(cross[n])}><rect x="-15" y="-15" width="30" height="30" rx="4"/><text y="6" text-anchor="middle">${i + 1}</text></g>`).join('')}</svg>`;

const verdict = gap => gap <= 2 ? 'good' : gap <= 8 ? 'fair' : 'bad', pts = n => `${n} point${n === 1 ? '' : 's'}`;
const plans = ['none', 'A', 'B'].flatMap(p => ['home', 'cab'].map(e => [p, e]));
function show() {
  const n = dug.size, k = Math.min(n, MAX), state = check(dug, prot, end), count = s => state.filter(x => x === s).length;
  $('acc-main').setAttribute('d', used(main[prot].flat()).map(e => beside(e, 4)).join(''));
  $('acc-branch').classList.toggle('copper', end === 'cab'); $('acc-of1').classList.toggle('idle', prot !== 'B');
  $('acc-scene').querySelectorAll('.house').forEach((e, i) => e.setAttribute('class', 'house ' + state[i]));
  $('acc-scene').querySelectorAll('.dig').forEach(e => { const on = dug.has(+e.dataset.e); e.classList.toggle('on', on); e.setAttribute('aria-pressed', on); });
  for (const b of $('acc-prot').children) b.setAttribute('aria-pressed', b.dataset.k === prot);
  for (const b of $('acc-end').children) b.setAttribute('aria-pressed', b.dataset.k === end);
  $('acc-line').textContent = end === 'cab' ? 'Copper to the homes' : 'Fiber to the homes';
  $('acc-n').textContent = n; $('acc-dig').value = k;
  $('acc-t').textContent = `${count('on')} of ${homes.length} homes are online`;
  const line = end === 'cab' ? 'line' : 'fiber', cut = count('fiber'), dark = count('power');
  $('acc-p').textContent = !n ? 'All streets are intact. Dig one up: tap a street, or move the slider.' : `${cut} lost their ${line}.${dark ? ` ${dark} still ${dark === 1 ? 'has' : 'have'} a working ${line}, but no power at the home or on the way.` : ' Everyone else still has power.'}`;
  const c = curves(prot, end), on = Math.round(c.on[k]), top = Math.max(...plans.map(p => Math.round(curves(...p).on[k]))), blind = Math.round(c.fib[k]) - on, extra = k => (km(k) - km('none')).toFixed(1);
  $('acc-tiles').innerHTML = window.tile('Homes online', on + '%', '', on === top ? k ? 'The best of all six plans' : 'Nothing is broken yet' : `${pts(top - on)} below the best plan`, verdict(top - on))
    + window.tile('Fiber for the backup', prot === 'none' ? 'None' : extra(prot) + ' km', '', { none: 'One cut can stop a whole area', A: `${(extra('A') - extra('B')).toFixed(1)} km more than Type B`, B: `${(extra('A') - extra('B')).toFixed(1)} km less than Type A` }[prot], { none: 'bad', A: 'fair', B: 'good' }[prot])
    + window.tile('If you ignore power', on + blind + '%', blind ? '▲' : '', blind ? `${pts(blind)} too optimistic` : 'No difference', verdict(blind));
  window.LAB.chart($('acc-chart'), { now: k / MAX, ticks: [[0, '0'], [.5, '4 streets dug up'], [1, '8']], lines: [['c', curves('none', 'cab').on], ['b', c.fib], ['a', c.on]], label: `Share of homes online while more streets are dug up. With 8 streets: your plan ${Math.round(c.on[MAX])}%, the same plan without looking at power ${Math.round(c.fib[MAX])}%.` });
}
const slide = () => { const n = +$('acc-dig').value; dug = new Set(order.slice(0, n)); show(); };
const tap = e => { const g = e.target.closest('.dig'); if (!g) return; stop(); const i = +g.dataset.e; dug.has(i) ? dug.delete(i) : dug.size < MAX && dug.add(i); order = [...dug, ...order.filter(x => !dug.has(x))]; show(); };
$('acc-scene').addEventListener('click', tap);
$('acc-scene').addEventListener('keydown', e => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); tap(e); } });
$('acc-prot').addEventListener('click', e => { const b = e.target.closest('button'); if (b) { prot = b.dataset.k; show(); } });
$('acc-end').addEventListener('click', e => { const b = e.target.closest('button'); if (b) { end = b.dataset.k; show(); } });
$('acc-dig').addEventListener('input', slide);
$('acc-new').onclick = () => { order = window.LAB.shuffles(++round, 1, streets.length)[0]; slide(); };
const stop = window.LAB.play($('acc-dig'), $('acc-play'), 9);
show();
});
