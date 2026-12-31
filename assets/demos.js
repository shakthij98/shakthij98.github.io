// The demo menu, and the readout tile that the RAN and satellite demos share.
window.tile = (name, value, arrow, change, verdict) => `<div class="tile ${verdict}"><dt>${name}</dt><dd>${value}</dd><p>${arrow ? `<span class="arr" aria-label="${arrow === '▲' ? 'up' : 'down'}">${arrow}</span> ` : ''}${change}</p><b class="verdict">${{ good: 'Good', fair: 'Fair', bad: 'Bad' }[verdict]}</b></div>`;
{
  const tabs = [...document.querySelectorAll('#demo-menu [role=tab]')], panel = t => document.getElementById(t.getAttribute('aria-controls'));
  const pick = t => tabs.forEach(x => { const on = x === t; x.setAttribute('aria-selected', on); x.tabIndex = on ? 0 : -1; panel(x).hidden = !on; });
  tabs.forEach((t, i) => {
    t.onclick = () => pick(t);
    t.onkeydown = e => { const d = { ArrowDown: 1, ArrowRight: 1, ArrowUp: -1, ArrowLeft: -1 }[e.key]; if (d) { e.preventDefault(); const n = tabs[(i + d + tabs.length) % tabs.length]; pick(n); n.focus(); } };
  });
  // A link such as #demo-sat opens that demo.
  const open = hash => { const t = tabs.find(x => '#' + x.getAttribute('aria-controls') === hash); if (t) pick(t); };
  document.addEventListener('click', e => { const a = e.target.closest('a[href^="#demo-"]'); if (a) open(a.hash); });
  addEventListener('hashchange', () => open(location.hash)); open(location.hash);
}
// Shared by the rail and access demos: repeatable random orders, and a small line chart.
window.LAB = {
  // Runs once, when the demo is opened for the first time, so that the page itself loads quickly.
  whenOpen(panel, run) { if (!panel.hidden) return run(); const w = new MutationObserver(() => { if (!panel.hidden) { w.disconnect(); run(); } }); w.observe(panel, { attributeFilter: ['hidden'] }); },
  shuffles(seed, runs, n) {
    const rnd = () => { seed = seed + 0x6D2B79F5 | 0; let t = Math.imul(seed ^ seed >>> 15, 1 | seed); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };
    return Array.from({ length: runs }, () => { const a = [...Array(n).keys()]; for (let i = n - 1; i > 0; i--) { const j = Math.floor(rnd() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; });
  },
  // lines: [class, percentages]. ticks: [position 0 to 1, label]. now: position 0 to 1.
  chart(host, { lines, ticks, now, label }) {
    const W = 560, H = 236, L = 66, R = 14, T = 12, B = 32, X = f => L + (W - L - R) * f, Y = v => H - B - (H - B - T) * v / 100;
    host.innerHTML = `<svg viewBox="0 0 ${W} ${H}" role="img" aria-label="${label}">${[0, 50, 100].map(v => `<path d="M${L} ${Y(v)}H${W - R}" stroke="var(--line)"/><text x="${L - 8}" y="${Y(v) + 5}" text-anchor="end">${v}%</text>`).join('')}` +
      ticks.map(([f, t]) => `<text x="${X(f)}" y="${H - 6}" text-anchor="${f === 1 ? 'end' : 'middle'}">${t}</text>`).join('') + `<path d="M${X(now)} ${T}V${H - B}" stroke="var(--ink)" stroke-width="2" stroke-dasharray="3 5"/>` +
      lines.map(([c, v]) => `<path class="ln ${c}" d="M${v.map((y, i) => `${X(i / (v.length - 1))} ${Y(y)}`).join('L')}"/>`).join('') + '</svg>';
  },
  // Moves a slider from its start to its end, as if someone pulled it.
  play(slider, button, seconds) {
    const calm = matchMedia('(prefers-reduced-motion:reduce)').matches, to = +slider.max; let frame = 0, own = false;
    const set = v => { own = true; slider.value = v; slider.dispatchEvent(new Event('input')); own = false; };
    const stop = () => { cancelAnimationFrame(frame); frame = 0; button.textContent = 'Play the test'; };
    slider.addEventListener('input', () => { if (!own) stop(); });
    button.onclick = () => {
      if (frame) return stop();
      if (calm) return set(to);
      const t0 = performance.now(); let shown = -1; button.textContent = 'Stop';
      const step = now => { const t = Math.min(1, Math.max(0, now - t0) / seconds / 1000), v = Math.round(t * to / slider.step) * slider.step; if (v !== shown) set(shown = v); if (t < 1) frame = requestAnimationFrame(step); else stop(); };
      frame = requestAnimationFrame(step);
    };
    return stop;
  }
};
