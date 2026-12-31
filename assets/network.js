// The 17-city German topology (SNDlib "nobel-germany"), positions adjusted for legibility,
// plus the small amount of graph logic both interactive maps need.
window.NET = (() => {
  // name: [x, y, label side]
  const cities = {
    Norden: [80, 60, 't'], Hamburg: [355, 60, 't'], Bremen: [228, 132, 'l'], Hannover: [330, 232, 'l'], Berlin: [600, 205, 't'],
    Essen: [66, 330, 't'], Dortmund: [162, 352, 'r'], Düsseldorf: [70, 440, 'l'], Cologne: [172, 508, 'bl'], Leipzig: [540, 392, 'r'],
    Frankfurt: [270, 560, 'r'], Mannheim: [205, 672, 'l'], Karlsruhe: [180, 772, 'l'], Stuttgart: [292, 812, 'b'], Nuremberg: [455, 690, 'r'],
    Ulm: [388, 862, 'b'], Munich: [545, 872, 'b']
  };
  const links = 'Hannover-Berlin Hannover-Bremen Hannover-Dortmund Hannover-Frankfurt Hannover-Hamburg Hannover-Leipzig Frankfurt-Cologne Frankfurt-Leipzig Frankfurt-Mannheim Frankfurt-Nuremberg Hamburg-Berlin Hamburg-Bremen Norden-Bremen Norden-Dortmund Berlin-Leipzig Munich-Nuremberg Munich-Ulm Ulm-Stuttgart Nuremberg-Leipzig Nuremberg-Stuttgart Stuttgart-Karlsruhe Karlsruhe-Mannheim Essen-Dortmund Essen-Düsseldorf Dortmund-Cologne Düsseldorf-Cologne'.split(' ').map(l => l.split('-'));
  const names = Object.keys(cities), near = Object.fromEntries(names.map(n => [n, []]));
  for (const [a, b] of links) { near[a].push(b); near[b].push(a); }

  // Shortest route by number of hops, or null.
  function route(from, to, off) {
    const prev = { [from]: from }, queue = [from];
    while (queue.length) {
      const c = queue.shift();
      if (c === to) { const p = [c]; while (p[0] !== from) p.unshift(prev[p[0]]); return p; }
      for (const n of near[c]) if (!(n in prev) && !off.has(n)) { prev[n] = c; queue.push(n); }
    }
    return null;
  }
  // Pairs of running cities that can still reach each other.
  function pairs(off) {
    const seen = new Set(), up = names.filter(n => !off.has(n)); let ok = 0;
    for (const s of up) {
      if (seen.has(s)) continue;
      const q = [s]; seen.add(s); let k = 0;
      while (q.length) { const c = q.pop(); k++; for (const n of near[c]) if (!off.has(n) && !seen.has(n)) { seen.add(n); q.push(n); } }
      ok += k * (k - 1) / 2;
    }
    return { ok, all: up.length * (up.length - 1) / 2 };
  }
  function draw(host, { label, onTap, fixed = [], letters = false }) {
    const line = ([a, b]) => { const [x1, y1] = cities[a], [x2, y2] = cities[b]; return `<line class="wire" data-l="${a}-${b}" x1="${x1}" y1="${y1}" x2="${x2}" y2="${y2}"/>`; };
    const at = { t: [0, -26, 'middle'], b: [0, 38, 'middle'], l: [-26, 6, 'end'], r: [26, 6, 'start'], bl: [-6, 38, 'end'] };
    const city = n => {
      const [x, y, s] = cities[n], [dx, dy, anchor] = at[s], tap = onTap && !fixed.includes(n);
      return `<g class="city${tap ? ' tap' : ''}${fixed.includes(n) ? ' end' : ''}" data-n="${n}" transform="translate(${x} ${y})"${tap ? ` tabindex="0" role="button" aria-label="${n}"` : ''}>` +
        `<circle class="hit" r="34"/><circle class="ring" r="25"/><circle class="dot" r="15"/><path class="x" d="M-6-6 6 6M6-6-6 6"/>` +
        (letters ? '<text class="who" y="6"></text>' : '') + `<text class="lbl" x="${dx}" y="${dy}" text-anchor="${anchor}">${n}</text></g>`;
    };
    host.innerHTML = `<svg class="net" viewBox="-64 12 716 900" role="${onTap ? 'group' : 'img'}" aria-label="${label}">${links.map(line).join('')}<polyline class="route"/><polyline class="pkt"/>${names.map(city).join('')}</svg>`;
    const svg = host.firstChild, G = Object.fromEntries([...svg.querySelectorAll('.city')].map(g => [g.dataset.n, g]));
    if (onTap) {
      const hit = e => { const g = e.target.closest('.tap'); if (g) onTap(g.dataset.n); };
      svg.addEventListener('click', hit);
      svg.addEventListener('keydown', e => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); hit(e); } });
    }
    return ({ off = new Set(), path = null, who = null, cut = [], tappable }) => {
      for (const n of names) {
        const c = G[n].classList;
        c.toggle('off', off.has(n)); c.toggle('cut', cut.includes(n));
        if (tappable !== undefined) { c.toggle('tap', tappable); tappable ? (G[n].setAttribute('tabindex', 0), G[n].setAttribute('role', 'button')) : (G[n].removeAttribute('tabindex'), G[n].removeAttribute('role')); }
        for (const m of 'ABC') c.toggle(m, !!who && who[n] === m);
        const w = G[n].querySelector('.who'); if (w) w.textContent = who ? who[n] : '';
        if (letters) G[n].setAttribute('aria-label', n + (who ? `, manufacturer ${who[n]}` : ''));
        else if (onTap && !fixed.includes(n)) G[n].setAttribute('aria-pressed', off.has(n));
      }
      svg.querySelectorAll('.wire').forEach(w => w.classList.toggle('off', w.dataset.l.split('-').some(n => off.has(n))));
      const pts = path ? path.map(n => cities[n].slice(0, 2).join()).join(' ') : '';
      svg.querySelectorAll('polyline').forEach(p => p.setAttribute('points', pts));
    };
  }
  return { names, near, route, pairs, draw };
})();
