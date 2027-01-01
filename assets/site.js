{
const P = window.PROFILE, NET = window.NET, $ = id => document.getElementById(id);
const esc = s => String(s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const pubs = Object.fromEntries(P.publications.map(p => [p.id, p]));
const count = ['no', 'one', 'two', 'three', 'four', 'five', 'six', 'seven', 'eight', 'nine', 'ten'];
const list = a => a.length < 2 ? a.join('') : a.slice(0, -1).join(', ') + (a.length > 2 ? ', and ' : ' and ') + a[a.length - 1];
const tags = t => t.map(k => `<span class="tag" style="--c:var(--${k})">${P.themes[k].name}</span>`).join(' ');
const ref = id => { const p = pubs[id]; return `<a href="#p-${id}">${esc(p.venue.match(/\(([A-Za-z]+)\)$/)?.[1] || p.venue)} ${p.year}</a>`; };
const buttons = (host, options, onPick) => {
  host.innerHTML = options.map(([k, name], i) => `<button type="button" data-k="${k}" aria-pressed="${!i}"${P.themes[k] ? ` style="--c:var(--${k})"` : ''}>${name}</button>`).join('');
  host.addEventListener('click', e => { const b = e.target.closest('button'); if (b) pick(b.dataset.k); });
  const pick = k => { for (const b of host.children) b.setAttribute('aria-pressed', b.dataset.k === k); onPick(k); };
  return pick;
};
const themeOptions = Object.entries(P.themes).map(([k, t]) => [k, t.name]);

/* Hero puzzle */
{
  const off = new Set(), ends = ['Hamburg', 'Munich'];
  const cutOff = s => !NET.route(...ends, s);
  const paint = NET.draw($('hero-map'), { label: 'Network map of 17 German cities. Hamburg is linked to Munich. Each other city is a button that takes it offline.', fixed: ends, onTap: n => { off.has(n) ? off.delete(n) : off.add(n); show(); } });
  const show = () => {
    const path = NET.route(...ends, off), n = off.size;
    let msg;
    if (path) msg = (n ? `${n} ${n > 1 ? 'cities' : 'city'} offline. ` : '') + `Traffic now runs through ${list(path.slice(1, -1))}.`;
    else {
      const minimal = [...off].every(x => { const s = new Set(off); s.delete(x); return !cutOff(s); });
      msg = minimal ? `Cut off by ${list([...off])}. That is a <u>minimal cut set</u>: bring back any one of them and traffic flows again.` + (n > 2 ? ' Two cities can do it, though.' : ' Much of my research starts here.')
        : `Cut off. The ${n} cities form a <u>cut set</u>. Not all of them were needed.`;
    }
    $('hero-status').innerHTML = msg; $('hero-reset').style.visibility = n ? 'visible' : 'hidden'; paint({ off, path });
  };
  $('hero-reset').onclick = () => { off.clear(); show(); };
  show();
}

/* Work */
{
  const show = k => {
    for (const side of ['wired', 'wireless', 'devops']) {
      const w = P.work[side].filter(x => k === 'all' || x.themes.includes(k));
      $(side).innerHTML = w.map(x => `<article class="item"><h3>${esc(x.title)}</h3><p>${esc(x.text)}</p>${x.themes.length ? `<p class="refs labels">${tags(x.themes)}</p>` : ''}${x.pubs.length || x.demo ? `<p class="refs">${x.pubs.map(ref).join('')}${x.demo ? `<a href="#${x.demo}">Try the demo</a>` : ''}</p>` : ''}</article>`).join('') || '<p class="none">Nothing under this question yet.</p>';
    }
    $('work-line').textContent = k === 'all' ? '' : P.themes[k].line;
  };
  buttons($('work-filter'), [['all', 'All work'], ...themeOptions], show); show('all');
}

/* Demo */
{
  const plan = o => Object.fromEntries(Object.entries(o).flatMap(([m, s]) => s.split(' ').map(n => [n, m])));
  const hubs = plan({ A: 'Hannover Frankfurt Nuremberg Leipzig Dortmund Stuttgart', B: 'Berlin Hamburg Bremen Cologne Munich Mannheim', C: 'Norden Essen Düsseldorf Karlsruhe Ulm' });
  const good = plan({ A: 'Hannover Norden Munich Nuremberg Essen Düsseldorf', B: 'Frankfurt Bremen Berlin Ulm Mannheim Cologne', C: 'Hamburg Stuttgart Karlsruhe Dortmund Leipzig' });
  const gone = (who, m) => new Set(NET.names.filter(n => who[n] === m));
  const lost = NET.pairs(gone(hubs, 'A')), pct = r => Math.round(100 * r.ok / r.all);
  const run = (off = new Set()) => NET.route('Hamburg', 'Munich', off);
  const scenes = [
    { s: 5, t: 'A network is bought, not just built', p: 'Seventeen cities, 26 fiber links. Traffic from Hamburg to Munich takes the shortest way.', v: { path: run() } },
    { s: 6, t: 'Three manufacturers share the job', p: 'Brand A is the favorite, so it gets the six busiest hubs. B and C fill in the rest.', v: { who: hubs, path: run() } },
    { s: 7, t: 'Then brand A is gone', p: 'A ban, a bankruptcy, or one bad software update can stop every A device on the same day.', v: { who: hubs, off: gone(hubs, 'A') }, m: lost },
    { s: 7, t: 'The weak spots are cut sets', p: 'Lose Frankfurt and Nuremberg together and Hamburg cannot reach Munich. Both came from A, so one failure took out both.', v: { who: hubs, cut: ['Frankfurt', 'Nuremberg'] } },
    { s: 7, t: 'Same brands, placed differently', p: 'Now no cut set, for any pair of cities, belongs to a single manufacturer. Nobody bought more equipment.', v: { who: good, cut: ['Frankfurt', 'Nuremberg'], path: run() } },
    ...['A', 'B', 'C'].map((m, i) => ({ s: i ? 2.5 : 4, t: `Take away ${m}`, p: 'Every city that is still running can reach every other one.', v: { who: good, off: gone(good, m), path: ['Hamburg', 'Munich'].some(c => good[c] === m) ? null : run(gone(good, m)) }, m: NET.pairs(gone(good, m)) })),
    { s: 5, t: 'That is network sovereignty', p: 'My work puts a number on it, finds the best placement within a budget, and gives operators the tools to do it.', v: { who: good, path: run() } }
  ];
  const total = scenes.reduce((a, x) => a + x.s, 0);
  let time = 0, on = false, last = 0, trying = false, shown = -1, own = { ...hubs }, fail = 'none';
  const paint = NET.draw($('demo-map'), { label: 'Animated map of 17 German cities, colored by equipment manufacturer', letters: true, onTap: n => { if (!trying) return; own[n] = 'BCA'['ABC'.indexOf(own[n])]; tryShow(); } });
  const meter = m => { $('meter').hidden = !m; if (m) { $('meter-n').textContent = pct(m) + '%'; $('meter-l').textContent = `of the pairs of running cities still reach each other (${m.ok} of ${m.all})`; $('meter-b').style.width = pct(m) + '%'; $('meter').className = 'meter ' + (pct(m) === 100 ? 'good' : 'bad'); } };
  const caption = (n, t, p) => { $('cap-n').textContent = n; $('cap-t').textContent = t; $('cap-p').textContent = p; };
  const show = () => {
    let t = time, i = 0; while (i < scenes.length - 1 && t >= scenes[i].s) t -= scenes[i++].s;
    $('seek').value = 1000 * time / total;
    if (i === shown) return; shown = i;
    const x = scenes[i]; caption(`Part ${i + 1} of ${scenes.length}`, x.t, x.p); meter(x.m); paint({ ...x.v, tappable: false });
  };
  const play = v => { on = v; $('play').textContent = v ? 'Pause' : time >= total ? 'Replay' : 'Play'; if (v) { last = performance.now(); requestAnimationFrame(tick); } };
  const tick = now => { if (!on) return; time = Math.min(total, time + (now - last) / 1000); last = now; show(); time >= total ? play(false) : requestAnimationFrame(tick); };
  const closeTry = () => { if (trying) { trying = false; shown = -1; $('try').hidden = true; $('try-open').hidden = false; } };
  const tryShow = () => { const off = gone(own, fail); caption('Your turn', 'Build a network that survives', ''); paint({ who: own, off, tappable: true }); meter(NET.pairs(off)); };
  $('play').onclick = () => { closeTry(); if (!on && time >= total) time = 0; play(!on); show(); };
  $('seek').oninput = e => { closeTry(); play(false); time = total * e.target.value / 1000; show(); play(false); };
  $('try-open').onclick = () => { play(false); trying = true; $('try').hidden = false; $('try-open').hidden = true; pickFail('A'); };
  const pickFail = buttons($('try-fail'), [['none', 'None'], ['A', 'A'], ['B', 'B'], ['C', 'C']], k => { fail = k; tryShow(); });
  $('try-hubs').onclick = () => { own = { ...hubs }; tryShow(); }; $('try-good').onclick = () => { own = { ...good }; tryShow(); };
  $('demo-refs').innerHTML = ['comag26', 'tr25', 'access26'].map(ref).join(', ') + '.';
  show();
  if (!matchMedia('(prefers-reduced-motion:reduce)').matches) {
    const seen = new IntersectionObserver(e => { if (e[0].isIntersecting) { seen.disconnect(); if (!on && !trying && !time) play(true); } }, { threshold: .55 });
    seen.observe($('demo-map'));
  }
}

/* Tools */
{
  const box = (x, y, c = '#fff') => `<rect x="${x}" y="${y}" width="46" height="26" rx="3" fill="${c}" stroke="#16293b" stroke-width="3"/>`;
  const art = {
    fastmcs: ['#a9d6da', '<g stroke="#16293b" stroke-width="4"><path d="M50 75 120 35 200 35 270 75 200 115 120 115zM120 35 120 115M200 35 200 115" fill="none"/><g fill="#fff"><circle cx="50" cy="75" r="11"/><circle cx="120" cy="35" r="11"/><circle cx="120" cy="115" r="11"/><circle cx="270" cy="75" r="11"/></g><g fill="#9c3f5e"><circle cx="200" cy="35" r="13"/><circle cx="200" cy="115" r="13"/></g></g><path d="M200 4v142" stroke="#9c3f5e" stroke-width="5" stroke-dasharray="9 8"/>'],
    pyrbd: ['#c5dcee', `<path d="M10 75h50M106 75h24v-32h20M130 75v32h20M196 43h24v32h20M196 107h24V75M286 75h26" fill="none" stroke="#16293b" stroke-width="4"/>${box(60, 62)}${box(150, 30)}${box(150, 94)}${box(240, 62)}`],
    pyrbdpp: ['#8db7da', `<path d="M8 75h304" stroke="#16293b" stroke-width="4"/>${[40, 138, 236].map(x => `<path d="M${x - 12} 75V43h70v64h-70z" fill="#8db7da" stroke="#16293b" stroke-width="4"/>${box(x, 30)}${box(x, 94)}`).join('')}`],
    pyrbd3: ['#2a66a5', '<g fill="none" stroke-width="8" stroke-linecap="round" stroke-linejoin="round"><path d="M30 75 100 30 220 30 290 75" stroke="#c5dcee"/><path d="M30 75 290 75" stroke="#fff"/><path d="M30 75 100 120 220 120 290 75" stroke="#a9d6da"/></g><g fill="#16293b" stroke="#fff" stroke-width="4"><circle cx="30" cy="75" r="13"/><circle cx="290" cy="75" r="13"/><circle cx="100" cy="30" r="9"/><circle cx="220" cy="30" r="9"/><circle cx="160" cy="75" r="9"/><circle cx="100" cy="120" r="9"/><circle cx="220" cy="120" r="9"/></g>'],
    pyrobust: ['#16293b', Array.from({ length: 84 }, (_, i) => { const c = i % 14, r = i / 14 | 0, v = c / 13 * 1.25 + r / 5 * .45 - .15 + Math.sin(c * 3 + r * 5) * .04; return `<rect x="${20 + c * 20}" y="${15 + r * 20}" width="18" height="18" fill="${v < .3 ? '#a9d6da' : v < .6 ? '#c5dcee' : v < .95 ? '#8db7da' : '#9c3f5e'}"/>`; }).join('')],
    suite: ['#edf4fa', '<rect x="50" y="18" width="220" height="150" rx="8" fill="#fff" stroke="#16293b" stroke-width="4"/><path d="M50 42h220M190 42v110" stroke="#16293b" stroke-width="4"/><g fill="#9c3f5e"><circle cx="64" cy="30" r="4"/><circle cx="77" cy="30" r="4" fill="#c5dcee"/><circle cx="90" cy="30" r="4" fill="#4d9aa3"/></g><path d="M75 120 105 68 150 80 165 128 110 132z" fill="none" stroke="#2a66a5" stroke-width="4"/><g fill="#2a66a5"><circle cx="75" cy="120" r="8"/><circle cx="105" cy="68" r="8"/><circle cx="150" cy="80" r="8"/><circle cx="165" cy="128" r="8"/><circle cx="110" cy="132" r="8"/></g><path d="M204 64h50M204 84h34M204 104h44M204 124h26" stroke="#8db7da" stroke-width="9"/>']
  };
  $('tool-list').innerHTML = P.tools.map(t => `<article class="tool"><svg viewBox="0 0 320 150" aria-hidden="true"><rect width="320" height="150" fill="${art[t.id][0]}"/>${art[t.id][1]}</svg><h3>${esc(t.name)}</h3><p class="small">${esc(t.lang)}</p><p>${esc(t.text)}</p>${t.install ? `<code>${esc(t.install)}</code>` : ''}<p class="refs"><a href="${esc(t.repo)}">GitHub</a>${ref(t.pub)}</p></article>`).join('');
}

/* Papers */

{
  const awards = P.publications.filter(p => p.award).length, first = P.publications.filter(p => p.authors.startsWith('S. Janardhanan')).length;
  $('papers-h').textContent = `${P.publications.length} papers`;
  $('papers-p').textContent = `${first} as first author, and ${count[awards]} with an award.`;
  let k = 'all', open = '';
  const fold = s => s.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '');
  // Every paper is a conference, journal or magazine publication; the finer kind goes below it.
  const type = p => ['Journal', 'Magazine', 'Conference'].includes(p.kind) ? p.kind : `Conference<small>${p.kind}</small>`;
  const row = p => `<li id="p-${p.id}"><div><h4><button type="button" aria-expanded="false" aria-controls="x-${p.id}">${esc(p.title)}</button></h4><p class="au">${esc(p.authors)}</p></div><span class="type">${type(p)}</span><div class="meta">${esc(p.venue)}${p.note ? ', ' + esc(p.note) : ''}<br>${tags(p.themes)}${p.award ? `<br><span class="aw">${esc(p.award)}</span>` : ''}</div><div class="brief" id="x-${p.id}" hidden></div></li>`;
  const brief = p => `<figure>${window.FIGURES[p.id]()}<figcaption>${esc(p.brief.caption)}</figcaption></figure><dl><dt>Question</dt><dd>${esc(p.brief.question)}</dd>${p.brief.idea ? `<dt>Idea</dt><dd>${esc(p.brief.idea)}</dd>` : ''}${p.brief.finding ? `<dt>Finding</dt><dd>${esc(p.brief.finding)}</dd>` : ''}</dl><p class="full">${p.doi ? `<a href="https://doi.org/${esc(p.doi)}">Read the paper</a>` : p.url ? `<a href="${esc(p.url)}">Find it in TUM’s library</a>` : 'The paper has no online link yet.'}</p>`;
  // One paper is open at a time. Choosing the open one again closes it.
  const toggle = id => {
    if (open) { const li = $('p-' + open); if (li) { li.classList.remove('open'); li.querySelector('button').setAttribute('aria-expanded', false); $('x-' + open).hidden = true; } }
    open = open === id ? '' : id;
    if (open) { const li = $('p-' + open), x = $('x-' + open); if (!x.innerHTML) x.innerHTML = brief(pubs[open]); x.hidden = false; li.classList.add('open'); li.querySelector('button').setAttribute('aria-expanded', true); }
  };
  const show = () => {
    const q = fold($('q').value.trim()); open = '';
    const hits = P.publications.filter(p => (k === 'all' || p.domain === k || p.themes.includes(k) || (k === 'award' && p.award)) && fold([p.title, p.authors, p.venue, p.year, p.kind, ['Journal', 'Magazine'].includes(p.kind) ? '' : 'conference'].join(' ')).includes(q));
    $('paper-count').textContent = hits.length === P.publications.length ? '' : hits.length ? `${hits.length} of ${P.publications.length} papers` : 'No paper matches. Try another word or choose All.';
    $('paper-list').innerHTML = [...new Set(hits.map(p => p.year))].map(y => `<section><div class="paper-head"><h3 class="yr">${y}</h3><span aria-hidden="true">Type</span><span aria-hidden="true">Venue</span></div><ol>${hits.filter(p => p.year === y).map(row).join('')}</ol></section>`).join('');
  };
  const pick = buttons($('paper-filter'), [['all', 'All'], ['wired', 'Wired'], ['wireless', 'Wireless'], ...themeOptions, ['award', 'Awarded']], v => { k = v; show(); });
  $('q').oninput = show; show();
  $('paper-list').addEventListener('click', e => {
    if (e.target.closest('.brief,a')) return;
    const li = e.target.closest('li'); if (!li || String(getSelection())) return;
    const y = li.getBoundingClientRect().top; toggle(li.id.slice(2));
    // Closing a tall paper above moves the list, so keep the chosen one where it was.
    scrollBy({ top: li.getBoundingClientRect().top - y, behavior: 'instant' });
  });
  // A link to a paper opens it, and first brings it back if it is filtered out.
  const visit = id => { if (!pubs[id]) return; if (!$('p-' + id)) { $('q').value = ''; pick('all'); } if (open !== id) toggle(id); };
  document.addEventListener('click', e => { const a = e.target.closest('a[href^="#p-"]'); if (a) visit(a.hash.slice(3)); });
  if (location.hash.startsWith('#p-')) visit(location.hash.slice(3));
}
$('split-refs').innerHTML = ['tnsm21', 'globecom20'].map(ref).join(', ') + '.'; $('sat-refs').innerHTML = ref('fnwf26') + '.'; $('rail-refs').innerHTML = ref('icsrs24') + '.'; $('acc-refs').innerHTML = ref('icton25c') + '.';

/* CV */
$('mail').innerHTML = `<a class="btn line" href="mailto:${esc(P.email)}">Email me</a>`;
$('exp').innerHTML = P.experience.map(j => `<article class="job"><b>${esc(j.role)}</b><p>${esc(j.org)}</p><p class="small">${esc(j.from)} to ${esc(j.to)}</p><ul>${j.points.map(x => `<li>${esc(x)}</li>`).join('')}</ul></article>`).join('');
$('edu').innerHTML = P.education.map(j => `<article class="job"><b>${esc(j.degree)}</b><p>${esc(j.org)}</p><p class="small">${esc(j.from)} to ${esc(j.to)}. ${esc(j.note)}</p></article>`).join('');
$('awards').innerHTML = P.awards.map(a => `<li><span class="y">${esc(a.year)}</span><span><b>${esc(a.name)}</b>${esc(a.for)}</span></li>`).join('');
$('skills').innerHTML = P.skills.map(s => `<dt>${esc(s.name)}</dt><dd>${esc(s.items.join(', '))}</dd>`).join('');
$('links').innerHTML = $('contact-list').innerHTML = `<a href="mailto:${esc(P.email)}">${esc(P.email)}</a>` + Object.entries(P.links).map(([n, u]) => `<a href="${esc(u)}">${esc(n)}</a>`).join('');
/* Contact menu in the top bar: the same links as in the footer */
{
  const open = v => { $('contact-list').hidden = !v; $('contact-btn').setAttribute('aria-expanded', v); };
  $('contact-btn').onclick = () => open($('contact-list').hidden);
  document.addEventListener('click', e => { if (!e.target.closest('#contact') || e.target.closest('#contact-list a')) open(false); });
  $('contact').addEventListener('keydown', e => { if (e.key === 'Escape') { open(false); $('contact-btn').focus(); } });
  $('contact').addEventListener('focusout', e => { if (e.relatedTarget && !$('contact').contains(e.relatedTarget)) open(false); });
}
if (location.hash.length > 1) document.getElementById(location.hash.slice(1))?.scrollIntoView();
}
