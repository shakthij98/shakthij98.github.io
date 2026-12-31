// Demo 1, RAN: where to split a 5G base station between a central unit (CU) and distributed units (DU).
// Functions, splits, fiber loads and interference factors follow Martínez Alba, Janardhanan, Kellerer, IEEE TNSM 2021 (Fig. 2 and Sec. V-B).
// The RLC-MAC load and all delays are 3GPP TR 38.801 reference values. The scene and its rules are simplified.
{
const $ = id => document.getElementById(id);
const fns = [['PDCP', 'Encrypts data and keeps it in order'], ['RLC', 'Cuts data up and repeats lost pieces'], ['MAC', 'Decides who may send, and when'], ['PHY', 'Turns bits into a radio signal'], ['RF', 'Sends it through the antenna']];
// Each reading: value, arrow and change against the first split, verdict.
const cuts = [null,
  { n: 'PDCP-RLC', g: 4, fiber: ['4 Gbit/s', '', 'The lightest load of all', 'good'], delay: ['1.5 to 10 ms', '', 'The most relaxed of all', 'good'], left: ['100%', '', 'Nothing is removed', 'bad'] },
  { n: 'RLC-MAC', g: 4, fiber: ['4 Gbit/s', '', 'Same as PDCP-RLC', 'good'], delay: ['about 0.1 ms', '▼', 'At least 15 times stricter', 'bad'], left: ['100%', '', 'Nothing is removed', 'bad'] },
  { n: 'MAC-PHY', g: 8, fiber: ['8 Gbit/s', '▲', '2 times the load', 'fair'], delay: ['0.25 ms', '▼', 'At least 6 times stricter', 'bad'], left: ['60%', '▼', '40% is removed', 'fair'] },
  { n: 'C-RAN', g: 160, fiber: ['160 Gbit/s', '▲', '40 times the load', 'bad'], delay: ['0.25 ms', '▼', 'At least 6 times stricter', 'bad'], left: ['1%', '▼', '99% is removed', 'good'] }];
let k = 1, pos = 50, auto = false, walk = 0;

$('stack').innerHTML = fns.map(([n, t], i) => (i ? `<button type="button" class="cut" data-k="${i}"><span>${cuts[i].n}</span></button>` : '') + `<div class="fn"><b>${n}</b><span>${t}</span></div>`).join('');
const rows = [...$('stack').querySelectorAll('.fn')], lines = [...$('stack').querySelectorAll('.cut')];

const mast = x => `<g transform="translate(${x} 0)"><path d="M0 128 -22 262M0 128 22 262M-9 182H9M-15 222H15" fill="none" stroke="var(--ink)" stroke-width="5" stroke-linecap="round"/><rect x="-7" y="104" width="14" height="36" rx="4" fill="var(--ink)"/></g>`;
$('scene').innerHTML = `<svg viewBox="0 0 560 330" role="img" aria-label="Two antenna sites connected by fiber to one central building, with a phone between them">
<path d="M0 262H560V330H0z" fill="var(--soft-blue)"/>
<g fill="none" stroke-linecap="round"><path class="fib" d="M222 60C150 60 100 66 100 104"/><path class="fib" d="M338 60C410 60 460 66 460 104"/></g>
${mast(100)}${mast(460)}
<rect x="212" y="14" width="136" height="92" rx="5" fill="var(--deep)"/><g id="win-c"></g>
<g id="win-1"></g><g id="win-2"></g>
<path class="ray" id="ray-1"/><path class="ray" id="ray-2"/>
<text id="note-1" class="note"></text><text id="note-2" class="note"></text>
<g id="phone"><rect x="-13" y="-25" width="26" height="46" rx="5" fill="var(--ink)"/><rect x="-9" y="-19" width="18" height="31" rx="1" fill="#fff"/></g>
<text x="280" y="128" text-anchor="middle">CU, one building</text><text x="100" y="316" text-anchor="middle">DU at antenna 1</text><text x="460" y="316" text-anchor="middle">DU at antenna 2</text></svg>`;
// One square per function. The building has a row for each antenna, each antenna has a column for itself.
const sq = (x, y, on) => `<rect x="${x}" y="${y}" width="18" height="18" rx="2" class="${on ? 'on' : ''}"/>`;
const five = f => Array.from({ length: 5 }, (_, i) => f(i)).join('');

function show() {
  const o = cuts[k], edge = 1 - Math.abs(pos - 50) / 50, near = edge < .4, mine = pos <= 50 ? 1 : 2, other = 3 - mine;
  rows.forEach((r, i) => r.classList.toggle('in-cu', i < k));
  lines.forEach((b, i) => { const on = i + 1 === k; b.classList.toggle('on', on); b.setAttribute('aria-pressed', on); b.setAttribute('aria-label', `${cuts[i + 1].n}: split between ${fns[i][0]} and ${fns[i + 1][0]}`); });
  $('win-c').innerHTML = five(i => sq(229 + i * 21, 32, i < k)) + five(i => sq(229 + i * 21, 66, i < k));
  $('win-1').innerHTML = five(i => sq(12, 152 + i * 21, i >= k)); $('win-2').innerHTML = five(i => sq(530, 152 + i * 21, i >= k));
  $('scene').querySelectorAll('.fib').forEach(f => f.setAttribute('stroke-width', 3 + 15 * Math.sqrt(o.g / 160)));
  const x = 150 + pos * 2.6, ph = 246; $('phone').setAttribute('transform', `translate(${x} ${ph})`);
  const mode = ['', 'hurt', 'hurt', 'wait', 'help'][k];
  for (const t of [1, 2]) {
    const tx = t === 1 ? 112 : 448, ty = 122, ray = $('ray-' + t), note = $('note-' + t), me = t === mine;
    ray.setAttribute('d', `M${tx} ${ty}L${x + (t === 1 ? -16 : 16)} ${ph - 22}`); ray.setAttribute('class', 'ray ' + (me ? 'good' : near ? 'far' : mode));
    note.textContent = me || near ? '' : { hurt: 'disturbs', wait: 'pauses', help: 'helps' }[mode]; note.setAttribute('class', 'note ' + mode);
    note.setAttribute('x', tx * .36 + x * .64 + (t === 1 ? -16 : 16)); note.setAttribute('y', ty * .36 + ph * .64 + 16); note.setAttribute('text-anchor', t === 1 ? 'end' : 'start');
  }
  $('sp-t').textContent = `${o.n}: ${k} of 5 functions in the CU`;
  $('sp-p').textContent = near
    ? k === 4 ? `The phone is close to antenna ${mine}, so there is little interference to remove. The fiber carries a heavy load for a small gain.` : `The phone is close to antenna ${mine}. There is little interference, so a light split is enough.`
    : ['', `The antennas do not coordinate. Antenna ${other} disturbs the phone at the cell edge.`, `The MAC still sits at each antenna, so nobody coordinates. Antenna ${other} keeps disturbing the phone.`, `One central scheduler serves both antennas. It tells antenna ${other} to pause while antenna ${mine} sends.`, 'The CU shapes both signals, so the antennas send to the phone together. Interference turns into useful signal.'][k];
  // Interference at the phone: how close it is to the cell edge, times what the split leaves. A simplified rule, not from a paper.
  const felt = edge * [0, 1, 1, .6, .01][k], level = felt < .4 ? 0 : felt < .75 ? 1 : 2;
  const why = near ? ['', `Close to antenna ${mine}`] : k === 4 ? ['▼', 'Removed by the split'] : k === 3 ? ['▼', 'Partly removed by the split'] : ['', level === 2 ? 'At the cell edge' : 'Near the cell edge'];
  $('sp-tiles').innerHTML = window.tile('Fiber load per cell', ...o.fiber) + window.tile('Longest delay allowed', ...o.delay) + window.tile('Interference left', ...o.left) + window.tile('Interference at the phone', ['Low', 'Medium', 'High'][level], ...why, ['good', 'fair', 'bad'][level]);
  $('sp-auto').setAttribute('aria-pressed', auto); $('sp-pos').value = pos;
}
const follow = () => { if (auto) { const e = 1 - Math.abs(pos - 50) / 50; k = e < .4 ? 1 : e < .75 ? 3 : 4; } };
const stopWalk = () => { cancelAnimationFrame(walk); walk = 0; };
$('stack').addEventListener('click', e => { const b = e.target.closest('.cut'); if (!b) return; stopWalk(); auto = false; k = +b.dataset.k; show(); });
$('sp-pos').addEventListener('input', e => { stopWalk(); pos = +e.target.value; follow(); show(); });
$('sp-auto').addEventListener('click', () => {
  stopWalk(); auto = !auto;
  if (auto && !matchMedia('(prefers-reduced-motion:reduce)').matches) {
    const t0 = performance.now();
    const step = now => { const t = Math.max(0, now - t0) / 9000; pos = 50 - 50 * Math.cos(Math.PI * Math.min(t, 1)); follow(); show(); if (t < 1) walk = requestAnimationFrame(step); };
    walk = requestAnimationFrame(step);
  }
  follow(); show();
});
show();
}
