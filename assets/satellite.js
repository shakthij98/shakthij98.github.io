// Demo 2, Satellite-RAN: one connection over 5G and a satellite, with Multipath TCP.
// Capacities, one-way delays and the recovery ranking are from the realistic loss profile in Janardhanan et al., IEEE FNWF 2026. The curve is simplified.
{
const $ = id => document.getElementById(id);
const CAP = { g5: 60, sat: 25 }, DELAY = { g5: 15, sat: 60 };
// Time to refill the 5G link, relative to the fastest group. The paper ranks BBR last without one figure for it.
const senders = {
  loss: { f: 1, t: 'BALIA and OLIA react to lost data. On realistic, lossy links they won: they refill 5G fastest.' },
  delay: { f: 1.5, t: 'Vegas and wVegas react to rising delay. They mistake the rush of repeated data for a traffic jam, and take 40 to 60% longer.' },
  speed: { f: 2.2, t: 'BBR first measures how fast the link is. That takes several round trips, so it was the slowest to recover.' }
};
const on = { g5: true, sat: true }, rate = { g5: 60, sat: 25 }, SPAN = 60, STEP = .5;
let how = 'loss', back = false, hist = Array(SPAN / STEP + 1).fill([60, 25]), last = 0, frame = 0, still = 0, script = [], clock = 0, acc = 0;
const calm = matchMedia('(prefers-reduced-motion:reduce)').matches;

$('sat-scene').innerHTML = `<svg viewBox="0 0 560 330" role="img" aria-label="An aircraft connected to a ground station twice: through a 5G mast and through a satellite">
<path d="M0 270H560V330H0z" fill="var(--soft-blue)"/>
<g class="way" id="way-sat"><path d="M150 134 318 62M352 66 474 214"/><path class="pk" d="M150 134 318 62"/><path class="pk" d="M352 66 474 214"/></g>
<g class="way" id="way-g5"><path d="M136 158 248 194M262 200 262 262 458 262"/><path class="pk" d="M136 158 248 194"/><path class="pk" d="M262 262H458"/></g>
<g transform="translate(335 52) rotate(18)"><rect x="-58" y="-13" width="36" height="26" fill="var(--blue)"/><rect x="22" y="-13" width="36" height="26" fill="var(--blue)"/><path d="M-46-13v26M-34-13v26M34-13v26M46-13v26" stroke="#fff" stroke-width="2"/><rect x="-16" y="-18" width="32" height="36" rx="4" fill="var(--ink)"/><path d="M-22 0h6M16 0h6" stroke="var(--ink)" stroke-width="5"/></g>
<g transform="translate(104 146) rotate(-8)" fill="var(--ink)"><path d="M-62 2C-62-9 28-14 52 0 28 12-50 12-62 2z"/><path d="M-4 0-34 38h15L22 2zM-4-6-26-32h12L16-6zM-50-2-66-26h13L-34-4z"/></g>
<path d="M262 190 242 270M262 190 282 270M254 222h16M248 246h28" fill="none" stroke="var(--ink)" stroke-width="5" stroke-linecap="round"/><rect x="255" y="172" width="14" height="32" rx="4" fill="var(--ink)"/>
<g fill="var(--ink)"><path d="M466 206A34 34 0 0 0 512 252z"/><path d="M482 236 470 272H506z"/></g>
<g id="x-sat" class="xx" transform="translate(236 98)"><circle r="15"/><path d="M-6-6 6 6M6-6-6 6"/></g><g id="x-g5" class="xx" transform="translate(194 177)"><circle r="15"/><path d="M-6-6 6 6M6-6-6 6"/></g>
<text x="104" y="212" text-anchor="middle">Aircraft</text><text x="404" y="42">Satellite</text><text x="262" y="306" text-anchor="middle">5G base station</text><text x="478" y="306" text-anchor="middle">Ground station</text></svg>`;

const W = 560, H = 190, L = 40, T = 14, B = 26, X = i => L + (W - L - 8) * i / (SPAN / STEP), Y = v => H - B - (H - B - T) * v / 90;
$('sat-chart').innerHTML = `<svg viewBox="0 0 ${W} ${H}" role="img" aria-label="Data rate over the last 60 seconds, 5G stacked on top of satellite">
${[0, 25, 85].map(v => `<path d="M${L} ${Y(v)}H${W - 8}" stroke="var(--line)"/><text x="${L - 8}" y="${Y(v) + 5}" text-anchor="end">${v}</text>`).join('')}
<path id="a-sat" fill="var(--sat)"/><path id="a-g5" fill="var(--blue)"/><text x="${L}" y="${H - 6}">60 seconds ago</text><text x="${W - 8}" y="${H - 6}" text-anchor="end">now</text></svg>`;
const area = (lo, hi) => 'M' + hist.map((h, i) => `${X(i)} ${Y(hi(h))}`).join('L') + 'L' + hist.map((h, i) => `${X(i)} ${Y(lo(h))}`).reverse().join('L') + 'z';

function show() {
  const both = on.g5 && on.sat, up = on.g5 || on.sat, cap = (on.g5 ? 60 : 0) + (on.sat ? 25 : 0);
  for (const w of ['g5', 'sat']) { $('way-' + w).classList.toggle('dead', !on[w]); $('x-' + w).style.display = on[w] ? 'none' : ''; const b = $('cut-' + w); b.setAttribute('aria-pressed', !on[w]); b.textContent = `${on[w] ? 'Cut' : 'Restore'} ${w === 'g5' ? 'the 5G link' : 'the satellite link'}`; }
  const [t, p] = both ? back ? ['5G is back', senders[how].t] : ['Two links, one connection', 'Multipath TCP uses 5G and the satellite at the same time. 5G is quicker and carries most of the data.']
    : on.sat ? ['5G is gone, the connection is not', 'All data moves to the satellite. It is slower and further away, but nothing has to reconnect.']
    : on.g5 ? ['The satellite is gone', '5G carries everything. It is the main path, so the loss hurts less.'] : ['Both links are gone', 'With no path left, the connection waits. Restore one link to carry on.'];
  $('sat-t').textContent = t; $('sat-p').textContent = p;
  $('sat-tiles').innerHTML = window.tile('Connection', up ? 'Up' : 'Lost', '', both ? 'Two ways to the ground' : up ? 'One way to the ground left' : 'No way to the ground', both ? 'good' : up ? 'fair' : 'bad')
    + window.tile('Room for data', cap + ' Mbit/s', both ? '' : '▼', both ? 'Both links together' : `${Math.round(100 - 100 * cap / 85)}% less`, both ? 'good' : on.g5 ? 'fair' : 'bad')
    + window.tile('Quickest way down', on.g5 ? '15 ms' : on.sat ? '60 ms' : 'none', on.g5 ? '' : up ? '▲' : '', on.g5 ? 'Through 5G' : on.sat ? '4 times longer' : 'No link', on.g5 ? 'good' : 'bad');
}
const plot = () => { $('a-sat').setAttribute('d', area(() => 0, h => h[1])); $('a-g5').setAttribute('d', area(h => h[1], h => h[0] + h[1])); };
// A cut link drops at once. A restored link climbs, 5G at the pace of the chosen sender.
const advance = dt => { for (const w of ['g5', 'sat']) rate[w] = on[w] ? rate[w] + (CAP[w] - rate[w]) * (1 - Math.exp(-dt / (w === 'g5' ? 5 * senders[how].f : 6))) : 0; hist = [...hist.slice(1), [rate.g5, rate.sat]]; };
function run() { still = 0; if (calm) { for (let i = 0; i < 40; i++) advance(STEP); plot(); return; } if (!frame) { last = performance.now(); frame = requestAnimationFrame(tick); } }
function tick(now) {
  const dt = Math.min(.1, (now - last) / 1000) * 5; last = now; clock += dt; acc += dt;
  while (script.length && clock >= script[0][0]) { const [, w, v] = script.shift(); set(w, v); if (!script.length) $('sat-play').textContent = 'Play the test again'; }
  while (acc >= STEP) { acc -= STEP; advance(STEP); still += STEP; }
  plot(); frame = still > SPAN * 1.1 && !script.length ? 0 : requestAnimationFrame(tick);
}
function set(w, v) { back = v && w === 'g5' && on.sat; on[w] = v; show(); run(); }
for (const w of ['g5', 'sat']) $('cut-' + w).onclick = () => { script = []; $('sat-play').textContent = 'Play the test'; set(w, !on[w]); };
$('sat-how').addEventListener('click', e => { const b = e.target.closest('button'); if (!b) return; how = b.dataset.k; for (const x of $('sat-how').children) x.setAttribute('aria-pressed', x === b); show(); });
$('sat-play').onclick = () => { clock = 0; back = false; on.g5 = on.sat = true; rate.g5 = 60; rate.sat = 25; hist = hist.map(() => [60, 25]); script = [[8, 'g5', false], [28, 'g5', true]]; if (calm) { script = []; set('g5', false); set('g5', true); return; } $('sat-play').textContent = 'Playing'; show(); run(); };
show(); plot();
}
