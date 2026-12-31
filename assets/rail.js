// Demo 4, Rail: how many connections between a railway's own network and the public core network are enough.
// Method of Janardhanan, Bermudez Serna, Doğan, Mas-Machuca, ICSRS 2024: break random links step by step, average over many orders,
// and compare plans with many, few and no connections. The two networks here are small sketches, not the networks of the paper.
window.LAB.whenOpen(document.getElementById('demo-rail'), () => {
const $ = id => document.getElementById(id);
// The first 12 are in both networks. Position on the map; label side in the core network.
const place = {
  Hamburg: [355, 60, 'r'], Bremen: [228, 132, 'l'], Hannover: [330, 232, 'r'], Berlin: [590, 205, 't'], Dortmund: [162, 352, 'l'], Cologne: [150, 508, 'l'], Leipzig: [540, 392, 'r'], Frankfurt: [270, 560, 'r'], Karlsruhe: [180, 772, 'l'], Stuttgart: [292, 812, 'b'], Nuremberg: [455, 690, 'r'], Munich: [545, 872, 'r'],
  Norden: [80, 60], Oldenburg: [160, 115], Uelzen: [372, 150], Ludwigslust: [470, 120], Wolfsburg: [470, 222], Bitterfeld: [575, 300], Osnabrück: [165, 235], Münster: [130, 290], Bielefeld: [245, 290], Göttingen: [345, 330], Kassel: [310, 405], Fulda: [345, 490], Erfurt: [445, 440], Saalfeld: [495, 500], Bamberg: [455, 600], Essen: [80, 345], Düsseldorf: [70, 430], Wuppertal: [165, 430], Koblenz: [185, 600], Mannheim: [205, 672], Würzburg: [365, 635], Aalen: [375, 760], Ulm: [388, 862], Augsburg: [460, 850], Ingolstadt: [515, 785]
};
const tracks = 'Norden-Oldenburg Oldenburg-Bremen Bremen-Hamburg Bremen-Hannover Bremen-Osnabrück Oldenburg-Osnabrück Osnabrück-Münster Osnabrück-Bielefeld Münster-Dortmund Münster-Essen Bielefeld-Dortmund Bielefeld-Hannover Hamburg-Uelzen Uelzen-Hannover Uelzen-Wolfsburg Hamburg-Ludwigslust Ludwigslust-Berlin Hannover-Wolfsburg Wolfsburg-Berlin Wolfsburg-Bitterfeld Berlin-Bitterfeld Bitterfeld-Leipzig Hannover-Göttingen Göttingen-Kassel Kassel-Dortmund Kassel-Fulda Göttingen-Erfurt Erfurt-Leipzig Erfurt-Fulda Erfurt-Saalfeld Leipzig-Saalfeld Saalfeld-Bamberg Bamberg-Nuremberg Bamberg-Würzburg Fulda-Frankfurt Fulda-Würzburg Dortmund-Essen Dortmund-Wuppertal Essen-Düsseldorf Düsseldorf-Cologne Wuppertal-Cologne Cologne-Koblenz Cologne-Frankfurt Koblenz-Frankfurt Frankfurt-Mannheim Koblenz-Mannheim Frankfurt-Würzburg Würzburg-Nuremberg Mannheim-Karlsruhe Mannheim-Stuttgart Karlsruhe-Stuttgart Stuttgart-Aalen Aalen-Nuremberg Stuttgart-Ulm Ulm-Augsburg Augsburg-Munich Augsburg-Nuremberg Nuremberg-Ingolstadt Ingolstadt-Munich'.split(' ');
const cores = 'Hamburg-Bremen Hamburg-Hannover Hamburg-Berlin Bremen-Hannover Bremen-Dortmund Hannover-Berlin Hannover-Dortmund Hannover-Leipzig Hannover-Frankfurt Berlin-Leipzig Leipzig-Nuremberg Leipzig-Frankfurt Dortmund-Cologne Cologne-Frankfurt Frankfurt-Nuremberg Frankfurt-Karlsruhe Karlsruhe-Stuttgart Stuttgart-Nuremberg Stuttgart-Munich Nuremberg-Munich'.split(' ');
const names = Object.keys(place), cities = names.slice(0, 12), M = names.length, at = n => names.indexOf(n), centers = ['Hamburg', 'Frankfurt', 'Munich'].map(at);
// Links: kind, one end, other end. Core cities are numbered after the stations.
const links = [...tracks.map(l => ['rail', ...l.split('-').map(at)]), ...cores.map(l => ['core', ...l.split('-').map(n => at(n) + M)]), ...cities.map((_, i) => ['join', i, i + M])];
const far = (a, b) => Math.hypot(place[names[a]][0] - place[names[b]][0], place[names[a]][1] - place[names[b]][1]);
const mine = names.map((_, i) => centers.reduce((a, b) => far(i, b) < far(i, a) ? b : a) + M); // the nearest data center

// Which stations still reach their data center, if the first `gone` links of an order are broken?
function online(plan, core, order, gone) {
  const up = Array.from({ length: M + cities.length }, (_, i) => i), top = x => { while (up[x] !== x) x = up[x] = up[up[x]]; return x; };
  for (let k = gone; k < order.length; k++) { const [t, a, b] = links[order[k]]; if (t === 'join' ? plan.has(a) : t === 'rail' || core) up[top(a)] = top(b); }
  return mine.map((c, i) => top(i) === top(c));
}
const orders = window.LAB.shuffles(2024, 200, links.length), STEPS = 8, MAX = 40, broken = pct => Math.round(links.length * pct / 100);
const curve = (plan, core = true) => Array.from({ length: STEPS + 1 }, (_, s) => { let n = 0; for (const o of orders) for (const ok of online(plan, core, o, broken(s * MAX / STEPS))) n += ok; return 100 * n / orders.length / M; });
const all = new Set(cities.keys()), least = new Set(centers);
// Found with curve(): add the city that keeps the most stations online, then the next one.
const best = new Set([...centers, at('Hannover'), at('Karlsruhe')]);
const top = curve(all), alone = curve(least, false), example = window.LAB.shuffles(1749, 1, links.length)[0];
let plan = new Set(best);

// Two maps lying above each other.
const flat = ([x, y], core) => [Math.round(.8 * x + .08 * (890 - y) - 20), Math.round(.28 * y + (core ? 12 : 274))], sheet = core => 'M' + [[24, 14], [632, 14], [632, 915], [24, 915]].map(p => flat(p, core).join(' ')).join('L') + 'z';
const spot = i => i < M ? flat(place[names[i]]) : flat(place[names[i - M]], true);
const line = (l, i) => { const [x1, y1] = spot(l[1]), [x2, y2] = spot(l[2]); return `<path class="lk ${l[0]}" data-i="${i}" d="M${x1} ${y1}L${x2} ${y2}"/>`; }, of = t => links.map((l, i) => l[0] === t ? line(l, i) : '').join('');
$('rail-scene').innerHTML = `<svg viewBox="0 0 560 536" role="group" aria-label="The railway's own network below, the public core network above, and the connections between them">
<path d="${sheet(false)}" fill="#e3e9ee"/><text class="plane" x="10" y="520">Rail network</text>${of('rail')}${names.map((n, i) => { const [x, y] = spot(i); return `<g class="st" transform="translate(${x} ${y})"><circle r="7"/><path d="M-3-3 3 3M3-3-3 3"/></g>`; }).join('')}
${of('join')}<path d="${sheet(true)}" fill="var(--wired)" fill-opacity=".38"/><text class="plane" x="10" y="260">Core network</text>${of('core')}
${cities.map((n, i) => { const [x, y] = spot(i + M), dc = centers.includes(i), side = place[n][2], d = dc ? 18 : 14; return `<g class="ct${dc ? ' dc' : ' tap'}" data-i="${i}" transform="translate(${x} ${y})"${dc ? '' : ` tabindex="0" role="button" aria-label="Connection in ${n}"`}><circle class="hit" r="21"/>${dc ? '<rect x="-12" y="-13" width="24" height="26" rx="3"/><path d="M-7-6H7M-7 0H7M-7 6H7"/>' : '<circle class="dot" r="9"/>'}<text x="${{ l: -d, r: d }[side] || 0}" y="${{ t: -17, b: 25 }[side] || 5}" text-anchor="${{ l: 'end', r: 'start' }[side] || 'middle'}">${n}</text></g>`; }).join('')}</svg>`;

const same = (a, b) => a.size === b.size && [...a].every(x => b.has(x)), presets = { least, best, all };
const verdict = gap => gap <= 4 ? 'good' : gap <= 9 ? 'fair' : 'bad', pts = n => `${n} point${n === 1 ? '' : 's'}`;
let mineCurve = curve(plan);
function show() {
  const pct = +$('rail-cut').value, s = pct * STEPS / MAX, gone = new Set(example.slice(0, broken(pct))), ok = online(plan, true, example, gone.size), left = ok.filter(Boolean).length;
  $('rail-scene').querySelectorAll('.lk').forEach(e => { const l = links[e.dataset.i]; e.classList.toggle('gone', gone.has(+e.dataset.i)); if (l[0] === 'join') e.classList.toggle('on', plan.has(l[1])); });
  $('rail-scene').querySelectorAll('.st').forEach((e, i) => e.classList.toggle('off', !ok[i]));
  $('rail-scene').querySelectorAll('.tap').forEach(e => { const on = plan.has(+e.dataset.i); e.classList.toggle('on', on); e.setAttribute('aria-pressed', on); });
  for (const b of $('rail-plan').children) b.setAttribute('aria-pressed', same(plan, presets[b.dataset.k]));
  $('rail-n').textContent = pct + '%';
  $('rail-t').textContent = `${left} of ${M} stations are online`;
  $('rail-p').textContent = pct ? `${gone.size} of ${links.length} links are broken in this example. ${left === M ? 'Every station still reaches its data center.' : 'A red station has lost the way to its data center.'}` : 'Nothing is broken. Each station sends its data to the nearest of three data centers.';
  const you = Math.round(mineCurve[s]), full = Math.round(top[s]), solo = Math.round(alone[s]), n = plan.size, saved = Math.round(100 - 100 * n / 12);
  $('rail-tiles').innerHTML = window.tile('Stations online', you + '%', '', you === full ? 'Same as with all 12 connections' : `${pts(full - you)} below all 12 connections`, verdict(full - you))
    + window.tile('Connections', `${n} of 12`, saved ? '▼' : '', saved ? `${saved}% less than all 12` : 'The most expensive plan', n <= 5 ? 'good' : n <= 8 ? 'fair' : 'bad')
    + window.tile('Rail network alone', solo + '%', '', solo === full ? 'No difference yet' : `${pts(full - solo)} below all 12 connections`, verdict(full - solo));
  window.LAB.chart($('rail-chart'), { now: pct / MAX, ticks: [[0, '0%'], [.5, '20% broken'], [1, '40%']], lines: [['c', alone], ['b', top], ['a', mineCurve]], label: `Share of stations online while more links break. With 40% broken: your plan ${Math.round(mineCurve[STEPS])}%, all connections ${Math.round(top[STEPS])}%, rail network alone ${Math.round(alone[STEPS])}%.` });
}
const change = p => { plan = p; mineCurve = curve(plan); show(); };
const tap = e => { const g = e.target.closest('.tap'); if (!g) return; const p = new Set(plan), i = +g.dataset.i; p.has(i) ? p.delete(i) : p.add(i); change(p); };
$('rail-scene').addEventListener('click', tap);
$('rail-scene').addEventListener('keydown', e => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); tap(e); } });
$('rail-plan').addEventListener('click', e => { const b = e.target.closest('button'); if (b) change(new Set(presets[b.dataset.k])); });
$('rail-cut').addEventListener('input', show);
window.LAB.play($('rail-cut'), $('rail-play'), 9);
show();
});
