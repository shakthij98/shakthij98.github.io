// Demo 5, Access: fiber and power cables share the streets of a town. Choose a protection type, dig up streets, and see who stays online.
// Method of Bermudez Serna, Janardhanan, Doğan, Sharma, Mas-Machuca, ICTON 2025: plan both networks along the streets, break streets in random
// order, and compare the protection types. The town, its cables and its numbers are made up and calculated here.
// ITU-T G.Sup51: Type A doubles only the feeder fiber. Type B doubles the feeder fiber and the OLT, which may stand in another place
// (dual parenting, drawn here). The remote node stays single in both.
window.LAB.whenOpen(document.getElementById('demo-acc'), () => {
const $ = id => document.getElementById(id);
// Crossings: 0 is OLT 1, 6 is OLT 2, 3 and 9 are the remote nodes, 13 and 14 are the ends of two side streets.
const cross = [[58, 206], [58, 112], [148, 112], [280, 112], [412, 112], [492, 112], [492, 206], [492, 300], [412, 300], [280, 300], [148, 300], [58, 300], [280, 206], [280, 24], [280, 388]];
const streets = '0-1 1-2 2-3 3-4 4-5 5-6 6-7 7-8 8-9 9-10 10-11 0-11 3-12 9-12 3-13 9-14'.split(' ').map(s => s.split('-').map(Number));
const street = (a, b) => streets.findIndex(s => s.includes(a) && s.includes(b)), along = (...n) => n.slice(1).map((x, i) => street(n[i], x));
const nodes = [3, 9], olts = [0, 6], stations = [4, 10];
// Feeder fibers of the two remote nodes: the working one, and the backup of each type.
const work = [[0, 1, 2, 3], [0, 11, 10, 9]], backup = { none: [], A: [[0, 11, 10, 9, 12, 3], [0, 1, 2, 3, 12, 9]], B: [[6, 5, 4, 3], [6, 7, 8, 9]] };
// Homes: remote node, other end of the street, distance from the node in pixels, side of the street. Power reaches a home through its node's crossing.
const homes = [[0, 13, 52, 1], [0, 13, 52, -1], [0, 2, 84, 1], [0, 4, 84, -1], [0, 12, 50, 1], [0, 12, 50, -1], [1, 14, 52, 1], [1, 14, 52, -1], [1, 10, 84, -1], [1, 8, 84, 1], [1, 12, 50, 1], [1, 12, 50, -1]]
  .map(([k, to, dist, side]) => ({ k, to, dist, side, e: street(nodes[k], to), power: [k ? street(10, 9) : street(4, 3), street(nodes[k], to)] }));
const oltPower = [along(10, 11, 0), along(4, 5, 6)];
const metres = n => n.slice(1).reduce((s, x, i) => s + Math.hypot(cross[x][0] - cross[n[i]][0], cross[x][1] - cross[n[i]][1]), 0); // 1 pixel is 1 m
const extra = t => Math.round(backup[t].reduce((s, r) => s + metres(r), 0) / 10) * 10;

// Which homes are online? With power, each home and each OLT also needs an unbroken power cable.
function check(dug, type, power) {
  const ok = p => !p.some(i => dug.has(i)), lit = oltPower.map(p => !power || ok(p));
  const fed = nodes.map((_, k) => ok(along(...work[k])) && lit[0] || type !== 'none' && ok(along(...backup[type][k])) && lit[type === 'B' ? 1 : 0]);
  return homes.map(h => fed[h.k] && !dug.has(h.e) && (!power || ok(h.power)));
}
const orders = window.LAB.shuffles(2025, 1000, streets.length), MAX = 5, memo = {};
const average = (type, power, n) => memo[type + power + n] ??= Math.round(100 * orders.reduce((s, o) => s + check(new Set(o.slice(0, n)), type, power).filter(Boolean).length, 0) / orders.length / homes.length);

let type = 'none', power = true, order = [street(1, 2), street(3, 12), street(9, 10), street(4, 5), street(7, 8)], dug = new Set(order.slice(0, 1)); // an example
const line = n => 'M' + n.map(x => cross[x].join(' ')).join('L'), put = ([x, y]) => `transform="translate(${x} ${y})"`;
// Power runs on the inner side of the ring, the Type A backup on the outer side, the fiber in the middle.
const powerLines = ['M412 121H196M271 24V206', 'M148 291H364M271 206V388M148 291H67V206', 'M412 121H483V206'], backupLines = { none: '', A: 'M49 206V103H289V309H49V206', B: line([6, 5, 4, 3]) + line([6, 7, 8, 9]) };
const spot = h => { const [x, y] = cross[nodes[h.k]], [x2, y2] = cross[h.to], len = Math.hypot(x2 - x, y2 - y), ux = (x2 - x) / len, uy = (y2 - y) / len, s = h.side; return { on: [x + ux * h.dist, y + uy * h.dist], at: [x + ux * h.dist - uy * 40 * s, y + uy * h.dist + ux * 40 * s] }; };
// The sign of a dug-up street stands in the part that no label covers.
const mid = ([a, b]) => { const w = nodes.includes(a) ? .33 : nodes.includes(b) ? .67 : .5; return [0, 1].map(k => Math.round(cross[a][k] * w + cross[b][k] * (1 - w))); }, label = (n, text, w, cls, id = '') => `<g class="office ${cls}" ${id} ${put(cross[n])}><rect x="${-w / 2}" y="-15" width="${w}" height="30" rx="5"/><text y="6" text-anchor="middle">${text}</text></g>`;
$('acc-scene').innerHTML = `<svg viewBox="0 0 560 412" role="group" aria-label="Map of a small made-up town: an OLT, two remote nodes, twelve homes, and the fiber and power cables under the streets"><rect width="560" height="412" fill="#dde7ef"/>
<path d="${streets.map(line).join('')}" stroke="#fff" stroke-width="30" stroke-linecap="round"/>
<path id="acc-pow" class="wire-p"/>
<path class="wire-f" d="${homes.map(h => { const { on, at } = spot(h); return `M${cross[nodes[h.k]]}L${on}L${at}`; }).join('')}"/><path class="wire-m" d="${work.map(line).join('')}"/><path class="wire-b" id="acc-back"/>
${streets.map((s, e) => `<g class="dig" data-e="${e}" tabindex="0" role="button" aria-label="Street ${e + 1}"><path class="hole" d="${line(s)}"/><path class="hit" d="${line(s)}"/><path class="cone" ${put(mid(s))} d="M-11 11 0-13 11 11z"/></g>`).join('')}
${homes.map(h => `<g class="house" ${put(spot(h).at)}><path d="M-14 13V-2L0-15 14-2V13z"/><path class="bolt" d="M2-8-5 2H0L-2 10 5-1H0z"/></g>`).join('')}
<g id="acc-bolts">${stations.map(n => `<g ${put(cross[n])}><circle r="15" class="trafo"/><path d="M3-10-6 2H0L-3 10 6-2H0z" fill="#fff"/></g>`).join('')}</g>
${nodes.map(n => label(n, 'Remote node', 124, 'node')).join('')}${label(0, 'OLT 1', 70, '')}${label(6, 'OLT 2', 70, '', 'id="acc-olt2"')}</svg>`;

const many = n => `${n} home${n === 1 ? '' : 's'}`;
const verdict = gap => gap <= 3 ? 'good' : gap <= 9 ? 'fair' : 'bad';
function show() {
  const n = dug.size, on = check(dug, type, power), up = on.filter(Boolean).length, fib = check(dug, type, false), dark = fib.filter((x, i) => x && !on[i]).length, cut = homes.length - up - dark;
  $('acc-back').setAttribute('d', backupLines[type]);
  $('acc-olt2').style.display = type === 'B' ? '' : 'none'; $('acc-bolts').style.display = power ? '' : 'none'; $('acc-pow').setAttribute('d', power ? powerLines.slice(0, type === 'B' ? 3 : 2).join('') : '');
  $('acc-key-b').hidden = type === 'none'; $('acc-key-p').hidden = !power;
  $('acc-scene').querySelectorAll('.house').forEach((e, i) => { e.classList.toggle('off', !on[i]); e.classList.toggle('dark', fib[i] && !on[i]); });
  $('acc-scene').querySelectorAll('.dig').forEach(e => { const x = dug.has(+e.dataset.e); e.classList.toggle('on', x); e.setAttribute('aria-pressed', x); });
  for (const b of $('acc-plan').children) b.setAttribute('aria-pressed', b.dataset.k === type);
  $('acc-power').textContent = power ? 'Hide the power cables' : 'Show the power cables';
  $('acc-n').textContent = n; $('acc-dig').value = n;
  $('acc-t').textContent = `${up} of ${homes.length} homes are online`;
  $('acc-p').textContent = { none: 'One OLT, and one feeder fiber to each remote node.', A: 'The feeder fiber is doubled. The OLT and the remote nodes are not.', B: 'The feeder fiber and the OLT are doubled. The remote nodes are not.' }[type]
    + (cut ? ` ${many(cut)} lost the fiber${dark ? `, and ${dark} only the power` : ''}.` : dark ? ` ${many(dark)} lost only the power.` : '');
  const mean = average(type, power, n), best = average('B', power, n), a = extra('A'), b = extra('B');
  $('acc-tiles').innerHTML = window.tile('Homes online on average', mean + '%', '', !n ? 'Nothing is broken yet' : type === 'B' ? 'The best of the three' : `${best - mean} points below Type B`, verdict(best - mean))
    + window.tile('Extra feeder fiber', { none: 'None', A: a + ' m', B: b + ' m' }[type], '', { none: 'But no backup either', A: `${a - b} m more than Type B`, B: `${a - b} m less than Type A` }[type], { none: 'bad', A: 'fair', B: 'good' }[type]);
}
const slide = () => { dug = new Set(order.slice(0, +$('acc-dig').value)); show(); };
const stop = window.LAB.play($('acc-dig'), $('acc-play'), 8);
const tap = e => { const g = e.target.closest('.dig'); if (!g) return; stop(); const i = +g.dataset.e; dug.has(i) ? dug.delete(i) : dug.size < MAX && dug.add(i); order = [...dug, ...order.filter(x => !dug.has(x))]; show(); };
$('acc-scene').addEventListener('click', tap);
$('acc-scene').addEventListener('keydown', e => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); tap(e); } });
$('acc-plan').addEventListener('click', e => { const b = e.target.closest('button'); if (b) { type = b.dataset.k; show(); } });
$('acc-power').onclick = () => { power = !power; show(); };
$('acc-dig').addEventListener('input', slide);
show();
});
