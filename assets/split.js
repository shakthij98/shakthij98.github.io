// Concept demo: where to split a 5G base station between a central unit (CU) and distributed units (DU).
// Split options and downlink rates: 3GPP TR 38.801 (100 MHz, 256QAM, 8 MIMO layers). The scene and its rules are simplified.
{
const $ = id => document.getElementById(id);
const fns = [['RRC', 'Sets up and controls each connection'], ['PDCP', 'Encrypts the data and keeps it in order'], ['High RLC', 'Asks again for lost data'], ['Low RLC', 'Cuts data into pieces that fit'], ['High MAC', 'Decides who may send, and when'], ['Low MAC', 'Repeats failed pieces within milliseconds'], ['High PHY', 'Coding and modulation'], ['Low PHY', 'Shapes the radio signal'], ['RF', 'Sends it through the antenna']];
const opts = [null,
  { g: 4, rate: '4 Gbit/s', delay: '10 ms' }, { g: 4, rate: '4 Gbit/s', delay: '1.5 to 10 ms', x: 'This is the split 3GPP standardized, as the F1 interface.' }, { g: 4, rate: 'just under 4 Gbit/s', delay: '1.5 to 10 ms' },
  { g: 4, rate: '4 Gbit/s', delay: 'about 0.1 ms' }, { g: 4, rate: '4 Gbit/s', delay: 'a few 0.1 ms' }, { g: 4.1, rate: '4.1 Gbit/s', delay: '0.25 ms' },
  { g: 86, lo: 10, rate: '10 to 86 Gbit/s', delay: '0.25 ms', x: 'Open RAN uses a variant of this one, called 7-2x, between radio and DU.' }, { g: 157.3, rate: '157 Gbit/s', delay: '0.25 ms' }];
let k = 2, pos = 50, auto = false, walk = 0;

$('stack').innerHTML = '<p class="unit cu"><b>Central unit (CU)</b> one building, many cells</p>' + fns.map(([n, t], i) => (i ? `<button type="button" class="cut" data-k="${i}"><span>Split here</span></button>` : '') + `<div class="fn"><b>${n}</b><span>${t}</span></div>`).join('') + '<p class="unit du"><b>Distributed unit (DU)</b> at every antenna</p>';
const rows = [...$('stack').querySelectorAll('.fn')], cuts = [...$('stack').querySelectorAll('.cut')];

const mast = x => `<g transform="translate(${x} 0)"><path d="M0 128 -22 262M0 128 22 262M-9 182H9M-15 222H15" fill="none" stroke="var(--ink)" stroke-width="5" stroke-linecap="round"/><rect x="-7" y="104" width="14" height="36" rx="4" fill="var(--ink)"/></g>`;
$('scene').innerHTML = `<svg viewBox="0 0 560 330" role="img" aria-label="Two antenna sites connected by fiber to one central building, with a phone between them">
<path d="M0 262H560V330H0z" fill="var(--soft-blue)"/>
<g fill="none" stroke-linecap="round"><path class="fib" d="M236 66C150 66 100 70 100 104"/><path class="fib" d="M324 66C410 66 460 70 460 104"/></g>
${mast(100)}${mast(460)}
<rect x="222" y="14" width="116" height="104" rx="5" fill="var(--deep)"/><g id="win-c"></g>
<g id="win-1"></g><g id="win-2"></g>
<path class="ray" id="ray-1"/><path class="ray" id="ray-2"/>
<text id="note-1" class="note"></text><text id="note-2" class="note"></text>
<g id="phone"><rect x="-13" y="-25" width="26" height="46" rx="5" fill="var(--ink)"/><rect x="-9" y="-19" width="18" height="31" rx="1" fill="#fff"/></g>
<text x="280" y="138" text-anchor="middle">Central building</text><text x="100" y="318" text-anchor="middle">Antenna 1</text><text x="460" y="318" text-anchor="middle">Antenna 2</text></svg>`;
// Each lit square is one function, so the squares show where the work happens.
const lit = (id, x, y, n, from) => { $(id).innerHTML = Array.from({ length: 9 }, (_, i) => `<rect x="${x + i % 3 * 22}" y="${y + (i / 3 | 0) * 22}" width="16" height="16" rx="2" class="${i >= from && i < from + n ? 'on' : ''}"/>`).join(''); };

function show() {
  const o = opts[k], edge = 1 - Math.abs(pos - 50) / 50, near = edge < .4, mine = pos <= 50 ? 1 : 2, other = 3 - mine;
  rows.forEach((r, i) => r.classList.toggle('in-cu', i < k));
  cuts.forEach((b, i) => { const on = i + 1 === k; b.classList.toggle('on', on); b.classList.toggle('above', i + 1 < k); b.setAttribute('aria-pressed', on);
    b.setAttribute('aria-label', `Option ${i + 1}: split between ${fns[i][0]} and ${fns[i + 1][0]}`); b.firstChild.textContent = on ? `Option ${k}: ${o.rate}` : 'Split here'; });
  lit('win-c', 250, 32, k, 0); lit('win-1', 8, 196, 9 - k, k); lit('win-2', 492, 196, 9 - k, k);
  $('scene').querySelectorAll('.fib').forEach(f => f.setAttribute('stroke-width', 4 + 14 * Math.sqrt(o.g / 157.3)));
  const x = 150 + pos * 2.6, ph = 246; $('phone').setAttribute('transform', `translate(${x} ${ph})`);
  const mode = k >= 7 ? 'help' : k >= 5 ? 'wait' : 'hurt';
  for (const t of [1, 2]) {
    const tx = t === 1 ? 112 : 448, ty = 122, ray = $('ray-' + t), note = $('note-' + t), me = t === mine;
    ray.setAttribute('d', `M${tx} ${ty}L${x + (t === 1 ? -16 : 16)} ${ph - 22}`); ray.setAttribute('class', 'ray ' + (me ? 'good' : near ? 'far' : mode));
    note.textContent = me || near ? '' : { hurt: 'disturbs', wait: 'pauses', help: 'helps' }[mode]; note.setAttribute('class', 'note ' + mode);
    note.setAttribute('x', tx * .36 + x * .64 + (t === 1 ? -16 : 16)); note.setAttribute('y', ty * .36 + ph * .64 + 16); note.setAttribute('text-anchor', t === 1 ? 'end' : 'start');
  }
  $('sp-t').textContent = `Option ${k}: ${k} of 9 functions in the CU`;
  $('sp-p').textContent = near
    ? mode === 'help' ? `The phone is close to antenna ${mine}, so there is little interference to remove. The fiber carries a heavy load for a small gain.` : `The phone is close to antenna ${mine}. There is little interference, so light coordination and modest fiber are enough.`
    : { hurt: `The two antennas do not coordinate their radio signals. Antenna ${other} disturbs the phone at the cell edge.`, wait: `One central scheduler serves both antennas. It tells antenna ${other} to pause while antenna ${mine} sends.`, help: 'The CU shapes both signals, so the antennas send to the phone together. Interference turns into useful signal.' }[mode];
  $('sp-rate').textContent = o.rate; $('sp-delay').textContent = o.delay; $('sp-x').textContent = o.x || '';
  $('sp-bar').style.width = 100 * o.g / 157.3 + '%'; $('sp-bar').style.opacity = o.lo ? .75 : 1;
  $('sp-auto').setAttribute('aria-pressed', auto); $('sp-pos').value = pos;
}
const follow = () => { if (auto) { const e = 1 - Math.abs(pos - 50) / 50; k = e < .4 ? 2 : e < .75 ? 6 : 7; } };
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
