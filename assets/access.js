// Demo 5, Access: fiber and power cables share the streets of a town. Choose a backup, dig up streets, and see who stays online.
// Method of Bermudez Serna, Janardhanan, Doğan, Sharma, Mas-Machuca, ICTON 2025: plan both networks along the streets, break streets in random
// order, and compare the ITU-T protection types. The town, its cables and its numbers are made up and calculated here.
window.LAB.whenOpen(document.getElementById('demo-acc'), () => {
const $ = id => document.getElementById(id);
// Crossings in rows of five, joined to their neighbors except for the missing streets.
const cross = [[48, 48], [168, 36], [288, 52], [404, 38], [514, 50], [40, 150], [160, 158], [282, 146], [398, 160], [520, 148], [50, 262], [166, 252], [290, 264], [402, 250], [512, 262], [42, 360], [164, 368], [284, 356], [406, 368], [516, 358]];
const missing = '12-13 11-12 10-11 5-6 16-17 7-8 13-14'.split(' '), streets = [];
for (let i = 0; i < 20; i++) for (const j of [i % 5 < 4 && i + 1, i < 15 && i + 5]) if (j && !missing.includes(i + '-' + j)) streets.push([i, j]);
const size = streets.map(([a, b]) => Math.hypot(cross[a][0] - cross[b][0], cross[a][1] - cross[b][1]));
const offices = [6, 13], splitters = [1, 8, 11, 17], stations = [2, 14, 16];

// Shortest way along the streets from one crossing to all others, as lists of streets.
function ways(from, cost = size) {
  const d = cross.map(() => Infinity), prev = [], todo = new Set(cross.keys()); d[from] = 0;
  while (todo.size) { const u = [...todo].reduce((a, b) => d[b] < d[a] ? b : a); todo.delete(u); streets.forEach(([a, b], i) => { const v = a === u ? b : b === u ? a : -1; if (v >= 0 && d[u] + cost[i] < d[v] - 1e-9) { d[v] = d[u] + cost[i]; prev[v] = [u, i]; } }); }
  return { d, to(t) { const p = []; while (t !== from) { p.push(prev[t][1]); t = prev[t][0]; } return p; } };
}
const fromSplit = splitters.map(c => ways(c)), fromPow = stations.map(s => ways(s));
// Cable from the closest source to one of the given crossings.
const cable = (src, ends) => { const o = src.flatMap((w, k) => ends.map(n => ({ k, n, len: w.d[n] }))).sort((a, b) => a.len - b.len)[0]; return { k: o.k, path: src[o.k].to(o.n) }; };
const homes = streets.map((ends, e) => ({ e, fiber: cable(fromSplit, ends), power: cable(fromPow, ends).path })), officePower = offices.map(n => cable(fromPow, [n]).path);
// Main fiber of each area. ITU-T G.Sup51: Type A doubles the feeder fiber only. Type B doubles the feeder fiber and the OLT, which may
// stand in another office (dual parenting, drawn here). The splitter stays single in both.
const main = { none: [], A: [], B: [] };
splitters.forEach(c => { const one = ways(offices[0]).to(c), avoid = size.map((s, i) => one.includes(i) ? s + 5000 : s); main.none.push([one]); main.A.push([one, ways(offices[0], avoid).to(c)]); main.B.push([one, ways(offices[1], avoid).to(c)]); });
const extra = k => (main[k].flat(2).reduce((s, i) => s + size[i], 0) - main.none.flat(2).reduce((s, i) => s + size[i], 0)) / 1000; // 100 units on the map are 100 m

// Which homes are online? With power, each home and each office also needs an unbroken power cable.
function check(dug, plan, power) {
  const ok = p => !p.some(i => dug.has(i)), lit = officePower.map(p => !power || ok(p));
  const area = main[plan].map(r => r.some((p, j) => ok(p) && lit[plan === 'B' ? j : 0]));
  return homes.map(h => !dug.has(h.e) && ok(h.fiber.path) && area[h.fiber.k] && (!power || ok(h.power)));
}
const orders = window.LAB.shuffles(2025, 300, streets.length), MAX = 6, memo = {};
const average = (plan, power, n) => memo[plan + power + n] ??= Math.round(100 * orders.reduce((s, o) => s + check(new Set(o.slice(0, n)), plan, power).filter(Boolean).length, 0) / orders.length / homes.length);

let plan = 'none', power = true, order = window.LAB.shuffles(1389, 1, streets.length)[0], dug = new Set(order.slice(0, 2));
const beside = (e, off) => { const [[x1, y1], [x2, y2]] = streets[e].map(n => cross[n]), dx = -(y2 - y1) / size[e] * off, dy = (x2 - x1) / size[e] * off; return `M${(x1 + dx).toFixed(1)} ${(y1 + dy).toFixed(1)}L${(x2 + dx).toFixed(1)} ${(y2 + dy).toFixed(1)}`; };
const used = lists => [...new Set(lists.flat())], put = ([x, y]) => `transform="translate(${x} ${y})"`, mid = e => [0, 1].map(k => (cross[streets[e][0]][k] + cross[streets[e][1]][k]) / 2);
// A home stands next to its street, moved towards the middle of the town, so that neighbors don't touch.
const plot = e => { const [x, y] = mid(e), [[x1, y1], [x2, y2]] = streets[e].map(n => cross[n]), ux = (x2 - x1) / size[e], uy = (y2 - y1) / size[e], toward = (vx, vy, by) => vx * (300 - x) + vy * (203 - y) < 0 ? -by : by, s = toward(-uy, ux, 32), t = toward(ux, uy, 16); return [Math.round(x - uy * s + ux * t), Math.round(y + ux * s + uy * t)]; };
$('acc-scene').innerHTML = `<svg viewBox="0 0 560 406" role="group" aria-label="Map of a small made-up town with its streets, homes and cables"><rect width="560" height="406" fill="#dde7ef"/>
<path d="${streets.map((_, e) => beside(e, 0)).join('')}" stroke="#fff" stroke-width="28" stroke-linecap="round"/>
<path id="acc-pow" class="wire-p" d="${used([...homes.map(h => [h.e, ...h.power]), ...officePower]).map(e => beside(e, -8)).join('')}"/><path class="wire-f" d="${used(homes.map(h => [h.e, ...h.fiber.path])).map(e => beside(e, 0)).join('')}"/><path class="wire-m" d="${used(main.none.flat()).map(e => beside(e, 0)).join('')}"/><path class="wire-b" id="acc-back"/>
${streets.map((_, e) => `<g class="dig" data-e="${e}" tabindex="0" role="button" aria-label="Street ${e + 1}"><path class="hole" d="${beside(e, 0)}"/><path class="hit" d="${beside(e, 0)}"/><path class="cone" ${put(mid(e))} d="M-11 11 0-13 11 11z"/></g>`).join('')}
${homes.map(h => `<g class="house" ${put(plot(h.e))}><path d="M-13 12V-2L0-14 13-2V12z"/><path class="bolt" d="M2-8-5 2H0L-2 9 5-1H0z"/></g>`).join('')}
<g id="acc-bolts">${stations.map(n => `<g ${put(cross[n])}><circle r="15" class="trafo"/><path d="M3-10-6 2H0L-3 10 6-2H0z" fill="#fff"/></g>`).join('')}</g>
${offices.map((n, i) => `<g class="office" id="acc-of${i}" ${put(cross[n])}><rect x="-46" y="-16" width="92" height="32" rx="5"/><text y="6" text-anchor="middle">Office ${i + 1}</text></g>`).join('')}</svg>`;

const verdict = gap => gap <= 3 ? 'good' : gap <= 9 ? 'fair' : 'bad';
function show() {
  const n = dug.size, on = check(dug, plan, power), up = on.filter(Boolean).length, fib = check(dug, plan, false), dark = fib.filter((x, i) => x && !on[i]).length, cut = homes.length - up - dark;
  $('acc-back').setAttribute('d', plan === 'none' ? '' : used(main[plan].map(r => r[1])).map(e => beside(e, 8)).join(''));
  $('acc-of1').style.display = plan === 'B' ? '' : 'none'; $('acc-pow').style.display = $('acc-bolts').style.display = power ? '' : 'none';
  $('acc-key-b').hidden = plan === 'none'; $('acc-key-p').hidden = !power;
  $('acc-scene').querySelectorAll('.house').forEach((e, i) => { e.classList.toggle('off', !on[i]); e.classList.toggle('dark', fib[i] && !on[i]); });
  $('acc-scene').querySelectorAll('.dig').forEach(e => { const x = dug.has(+e.dataset.e); e.classList.toggle('on', x); e.setAttribute('aria-pressed', x); });
  for (const b of $('acc-plan').children) b.setAttribute('aria-pressed', b.dataset.k === plan);
  $('acc-power').textContent = power ? 'Hide the power cables' : 'Show the power cables';
  $('acc-n').textContent = n; $('acc-dig').value = n;
  $('acc-t').textContent = `${up} of ${homes.length} homes are online`;
  const why = !n ? '' : power ? `${cut} lost their fiber, ${dark} only their power. ` : `${cut} lost their fiber. `;
  $('acc-p').textContent = why + { none: 'Each area hangs on one fiber route.', A: 'Each area has a backup route to the same office.', B: 'Each area has a backup route to a second OLT, the fiber equipment in another office.' }[plan];
  const mean = average(plan, power, n), best = average('B', power, n), a = extra('A').toFixed(1), b = extra('B').toFixed(1);
  $('acc-tiles').innerHTML = window.tile('Homes online on average', mean + '%', '', !n ? 'Nothing is broken yet' : plan === 'B' ? 'The best of the three plans' : `${best - mean} points below Type B`, verdict(best - mean))
    + window.tile('Extra fiber for the backup', { none: 'None', A: a + ' km', B: b + ' km' }[plan], '', { none: 'But no backup either', A: `More than the ${b} km for Type B`, B: `Less than the ${a} km for Type A` }[plan], { none: 'bad', A: 'fair', B: 'good' }[plan]);
}
const slide = () => { dug = new Set(order.slice(0, +$('acc-dig').value)); show(); };
const stop = window.LAB.play($('acc-dig'), $('acc-play'), 8);
const tap = e => { const g = e.target.closest('.dig'); if (!g) return; stop(); const i = +g.dataset.e; dug.has(i) ? dug.delete(i) : dug.size < MAX && dug.add(i); order = [...dug, ...order.filter(x => !dug.has(x))]; show(); };
$('acc-scene').addEventListener('click', tap);
$('acc-scene').addEventListener('keydown', e => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); tap(e); } });
$('acc-plan').addEventListener('click', e => { const b = e.target.closest('button'); if (b) { plan = b.dataset.k; show(); } });
$('acc-power').onclick = () => { power = !power; show(); };
$('acc-dig').addEventListener('input', slide);
show();
});
