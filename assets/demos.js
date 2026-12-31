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
